import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Loader2, Send, ShieldAlert, Sparkles } from 'lucide-react';
import { apiClient } from '../api/client';
import { EntitlementsResponse, MealPlan, UserProfile } from '../api/types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Toast, ToastState } from '../components/ui/Toast';
import { goalLabels } from '../utils/labels';
import { formatNumber } from '../utils/format';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  answerType?: string | null;
  warnings?: string[];
  sourcesUsed?: string[];
}

const welcomeMessage: ChatMessage = {
  id: 'welcome',
  sender: 'ai',
  text: 'Chào bạn, mình là NutriPlan AI Coach. Mình có thể giải thích thực đơn, đề xuất các món ăn thay thế lành mạnh, phân tích chỉ số kcal/macros và trả lời kiến thức dinh dưỡng tổng quan. Hãy đặt câu hỏi bất kỳ cho mình ở dưới nhé!'
};

const suggestedQuestions = [
  'Hôm nay tôi nên chú ý gì trong thực đơn?',
  'Có thể đổi món tối nhẹ bụng hơn không?',
  'Macro hôm nay có phù hợp mục tiêu của tôi không?',
  'Khoai lang luộc 200g chứa bao nhiêu calo?',
  'Tôi bị huyết áp cao thì cần lưu ý gì trong ăn uống?'
];

const answerTypeLabels: Record<string, string> = {
  meal_plan_context: 'Dựa trên thực đơn',
  general_nutrition: 'Ước tính tham khảo',
  medical_sensitive: 'Cần tư vấn chuyên gia',
  unsupported: 'Không thao tác trực tiếp'
};

export const AiCoachPage: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activePlan, setActivePlan] = useState<MealPlan | null>(null);
  const [entitlements, setEntitlements] = useState<EntitlementsResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const hasInteractedRef = useRef(false);

  const loadEntitlements = async () => {
    const nextEntitlements = await apiClient.getMyEntitlements().catch(() => null);
    if (nextEntitlements) setEntitlements(nextEntitlements);
  };

  const loadContext = async () => {
    try {
      const [profileResult, plansResult, entitlementResult, historyResult] = await Promise.allSettled([
        apiClient.getMyProfile(),
        apiClient.getMealPlans({ status: 'active' }),
        apiClient.getMyEntitlements(),
        apiClient.getAiCoachHistory(40)
      ]);

      if (profileResult.status === 'fulfilled') setProfile(profileResult.value);
      if (entitlementResult.status === 'fulfilled') setEntitlements(entitlementResult.value);
      if (plansResult.status === 'fulfilled' && plansResult.value.items.length > 0) {
        setActivePlan(await apiClient.getMealPlanById(plansResult.value.items[0].id));
      }
      if (historyResult.status === 'fulfilled' && historyResult.value.length > 0) {
        setMessages([
          welcomeMessage,
          ...historyResult.value.map((item) => ({
            id: item.id,
            sender: item.messageType === 'user' ? ('user' as const) : ('ai' as const),
            text: item.content,
            answerType: item.answerType,
            warnings: item.warnings,
            sourcesUsed: item.sourcesUsed
          }))
        ]);
      }
    } catch {
      setProfile(null);
      setActivePlan(null);
    }
  };

  useEffect(() => {
    loadContext();
  }, []);

  useEffect(() => {
    if (hasInteractedRef.current && chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, loading]);

  const aiCoachEntitlement = entitlements?.features.find((feature) => feature.featureCode === 'ai_coach');
  const aiLimit = aiCoachEntitlement?.limit ?? aiCoachEntitlement?.dailyLimit ?? null;
  const aiUsed = aiCoachEntitlement?.used ?? aiCoachEntitlement?.usedToday ?? 0;
  const aiRemaining = aiCoachEntitlement?.remaining ?? (aiLimit == null ? null : Math.max(0, aiLimit - aiUsed));
  const aiAllowed = aiCoachEntitlement?.allowed ?? true;
  const isPremium = Boolean(entitlements?.hasPremium);

  const contextRows = useMemo(() => {
    const rows: Array<[string, string]> = [];
    if (profile) {
      rows.push(['Mục tiêu lõi', goalLabels[profile.goal] || profile.goal]);
      rows.push(['Tần suất ăn', `${profile.mealsPerDay} bữa chính/ngày${profile.includeSnack ? ' + bữa phụ' : ''}`]);
      if (profile.allergies.length > 0) rows.push(['Dị ứng thức ăn', profile.allergies.join(', ')]);
      if (profile.medicalConditions.length > 0) rows.push(['Bệnh lý / Lưu ý', profile.medicalConditions.join(', ')]);
    }
    if (activePlan) {
      rows.push(['Thực đơn kích hoạt', activePlan.name]);
      rows.push(['Calories mục tiêu', `${formatNumber(activePlan.targetCalories)} kcal/ngày`]);
    }
    return rows;
  }, [profile, activePlan]);

  const sendMessage = async (event?: React.FormEvent, overrideMessage?: string) => {
    event?.preventDefault();
    const message = (overrideMessage || inputValue).trim();
    if (!message || loading) return;

    hasInteractedRef.current = true;

    if (!aiAllowed) {
      setToast({
        tone: 'info',
        message: isPremium
          ? 'Bạn đã sử dụng hết hạn ngạch AI Coach hôm nay. Vui lòng quay lại vào ngày mai.'
          : 'Bạn đã dùng hết 3 câu AI Coach miễn phí hôm nay. Vui lòng nâng cấp Premium để tiếp tục trò chuyện!'
      });
      return;
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'user',
      text: message
    };

    setMessages((items) => [...items, userMessage]);
    setInputValue('');
    setLoading(true);

    try {
      const response = await apiClient.chatWithAiCoach({
        message,
        includeTodayContext: true,
        includeProfileContext: true
      });
      setMessages((items) => [
        ...items,
        {
          id: crypto.randomUUID(),
          sender: 'ai',
          text: response.answer,
          answerType: response.answerType,
          warnings: response.warnings,
          sourcesUsed: response.sourcesUsed
        }
      ]);
      await loadEntitlements();
    } catch (err: any) {
      setToast({
        tone: 'error',
        message: err?.message || 'Không thể kết nối AI Coach. Vui lòng thử lại sau.'
      });
      await loadEntitlements();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-coach-page">
      {/* Page Header */}
      <div className="np-page-header">
        <div>
          <div className="np-page-header__eyebrow">Trợ lý cá nhân</div>
          <h1>AI Coach</h1>
          <p>
            Trò chuyện trực tiếp với trợ lý dinh dưỡng thông minh để giải đáp thắc mắc về chỉ số kcal, đa lượng chất (macros), các gợi ý đổi món hoặc tối ưu thực đơn hàng ngày của bạn.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            <span className="np-badge np-badge-mint" style={{ fontSize: 11 }}>Gemini AI</span>
            <span className="np-badge np-badge-shade" style={{ fontSize: 11 }}>Có guardrail an toàn</span>
            <span className={`np-badge ${isPremium ? 'np-badge-success' : 'np-badge-warning'}`} style={{ fontSize: 11 }}>
              {isPremium ? 'Gói Premium' : 'Gói Miễn phí'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Responsive Grid Layout */}
      <div className="ai-chat-layout">
        {/* Left Column: Chat Console */}
        <Card className="ai-chat-card">
          <div className="ai-chat-card__header">
            <div className="ai-chat-card__header-info">
              <div><Sparkles size={16} /></div>
              <span>NutriPlan AI Coach</span>
            </div>
            <div className="ai-chat-status">
              <div className="ai-chat-status-dot" />
              <span>Đang trực tuyến</span>
            </div>
          </div>

          <div className="ai-chat-messages" ref={chatContainerRef}>
            {messages.map((message) => {
              // Skip rendering welcome message if we want to show a gorgeous start screen (checked below)
              if (message.id === 'welcome' && messages.length === 1) return null;

              return (
                <div key={message.id} className={`ai-chat-message ai-chat-message--${message.sender}`}>
                  {message.sender === 'ai' && message.answerType && (
                    <span className={`ai-answer-badge ai-answer-badge--${message.answerType}`}>
                      {answerTypeLabels[message.answerType] || message.answerType}
                    </span>
                  )}
                  <p>{message.text}</p>
                  {message.sender === 'ai' && message.warnings && message.warnings.length > 0 && (
                    <div className="ai-chat-message__warnings">
                      <ShieldAlert size={14} />
                      <span>{message.warnings.join(' ')}</span>
                    </div>
                  )}
                  {message.sender === 'ai' && message.sourcesUsed && message.sourcesUsed.length > 0 && (
                    <small style={{ paddingLeft: 2, display: 'block', color: 'var(--shade-45)', fontSize: 11 }}>
                      Nguồn dữ liệu: {message.sourcesUsed.map(src => {
                        if (src === 'profile') return 'Hồ sơ sức khỏe';
                        if (src === 'today_meal_plan') return 'Thực đơn hôm nay';
                        if (src === 'dish_catalog') return 'Danh mục món ăn';
                        return src;
                      }).join(', ')}
                    </small>
                  )}
                </div>
              );
            })}

            {/* Starter dashboard when no chat history exists yet */}
            {messages.length === 1 && (
              <div className="ai-chat-starter">
                <h2>
                  <Sparkles size={18} style={{ color: 'var(--sage-primary)' }} />
                  Bắt đầu trò chuyện cùng AI Coach
                </h2>
                <p>
                  NutriPlan AI Coach tự động phân tích chỉ số sinh học trong hồ sơ của bạn cùng kế hoạch ăn uống hiện tại để cung cấp các phân tích dinh dưỡng được cá nhân hóa cao.
                </p>
                <div style={{ borderTop: '1px solid var(--hairline-light)', paddingTop: 16 }}>
                  <span className="eyebrow-cap" style={{ display: 'block', marginBottom: 10, color: 'var(--shade-50)' }}>
                    Câu hỏi thường gặp:
                  </span>
                  <div className="ai-suggestion-list">
                    {suggestedQuestions.map((question) => (
                      <button key={question} type="button" onClick={() => sendMessage(undefined, question)}>
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* AI thinking state indicator */}
            {loading && (
              <div className="ai-chat-message ai-chat-message--ai">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'var(--canvas-light)', border: '1px solid var(--hairline-light)', borderRadius: 16, borderBottomLeftRadius: 4, color: 'var(--shade-50)' }}>
                  <Loader2 size={15} className="spin" />
                  <span className="micro" style={{ fontWeight: 500 }}>AI Coach đang phân tích dữ liệu...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom input area */}
          <form className="ai-chat-input" onSubmit={sendMessage}>
            <input
              className="np-input"
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              maxLength={1000}
              placeholder={
                !aiAllowed
                  ? 'Hạn ngạch hôm nay đã hết. Hãy quay lại vào ngày mai!'
                  : 'Hỏi về thực đơn hôm nay, calories nguyên liệu, món thay thế...'
              }
              disabled={!aiAllowed || loading}
              style={{ borderRadius: 'var(--radius-pill)', paddingLeft: 18, height: 40 }}
            />
            <Button
              type="submit"
              disabled={loading || !inputValue.trim() || !aiAllowed}
              aria-label="Gửi câu hỏi"
              style={{ borderRadius: '50%', width: 40, height: 40, padding: 0, display: 'grid', placeItems: 'center' }}
            >
              <Send size={15} />
            </Button>
          </form>
        </Card>

        {/* Right Column: Context, Quota and Safety Guardrails */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Card 1: Context values */}
          <Card className="ai-coach-panel">
            <h2>Context AI đang sử dụng</h2>
            <p className="micro" style={{ color: 'var(--shade-50)', lineHeight: '18px', margin: 0 }}>
              AI Coach sử dụng thông tin cơ thể và thực đơn của bạn làm ngữ cảnh đầu vào để tối ưu câu trả lời:
            </p>

            {contextRows.length > 0 ? (
              <div className="ai-coach-context">
                {contextRows.map(([label, value]) => (
                  <div key={label} className="ai-coach-context-row">
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: 14, border: '1px dashed var(--hairline-light)', borderRadius: 'var(--radius-md)', textAlign: 'center', background: 'var(--canvas-cream)' }}>
                <p className="micro" style={{ color: 'var(--shade-50)', lineHeight: '18px', margin: 0 }}>
                  Chưa thiết lập hồ sơ hoặc thực đơn hoạt động. Bạn có thể cập nhật để AI cá nhân hóa tốt hơn.
                </p>
                <Link to="/profile" style={{ fontSize: 12, color: 'var(--sage-dark)', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 8 }}>
                  Cập nhật hồ sơ ngay <ArrowUpRight size={13} />
                </Link>
              </div>
            )}

            {contextRows.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                <span className="np-badge np-badge-mint" style={{ fontSize: 10 }}>profile_database</span>
                {activePlan && <span className="np-badge np-badge-mint" style={{ fontSize: 10 }}>meal_plan_active</span>}
                <span className="np-badge np-badge-mint" style={{ fontSize: 10 }}>dish_catalog</span>
              </div>
            )}
          </Card>

          {/* Card 2: Quota display */}
          <Card className="ai-coach-panel">
            <h2>Hạn ngạch hằng ngày</h2>
            <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: aiAllowed ? 'rgba(22, 163, 74, 0.04)' : '#fef2f2', border: `1px solid ${aiAllowed ? 'rgba(22, 163, 74, 0.15)' : '#fee2e2'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span className="micro" style={{ color: 'var(--shade-50)', fontWeight: 600 }}>CÂU HỎI CÒN LẠI</span>
                <span className={`np-badge ${isPremium ? 'np-badge-success' : 'np-badge-warning'}`} style={{ fontSize: 10 }}>
                  {isPremium ? 'Premium' : 'Free Member'}
                </span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 700, color: aiAllowed ? 'var(--sage-dark)' : '#b91c1c', letterSpacing: '-0.5px' }}>
                {aiLimit == null ? 'Không giới hạn' : `${aiRemaining}/${aiLimit} câu`}
              </div>
              <p className="micro" style={{ color: 'var(--shade-60)', marginTop: 8, lineHeight: '16px', margin: 0 }}>
                {isPremium
                  ? 'Tài khoản Premium của bạn được cấp 30 lượt truy vấn AI chất lượng cao mỗi ngày.'
                  : 'Tài khoản Miễn phí được cấp 3 lượt trải nghiệm AI cơ bản mỗi ngày.'}
              </p>
            </div>

            {!isPremium && (
              <div style={{ borderTop: '1px solid var(--hairline-light)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p className="micro" style={{ color: 'var(--shade-50)', lineHeight: '18px', margin: 0 }}>
                  Nâng cấp gói Premium để nhận tới <strong>30 câu hỏi mỗi ngày</strong>, mở khóa toàn bộ gợi ý món ăn nâng cao và nhận phản hồi AI sâu sắc hơn từ trợ lý ảo.
                </p>
                <Link
                  to="/pricing"
                  className="btn btn-sm btn-primary"
                  style={{ textDecoration: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, fontWeight: 600, height: 36, width: '100%', borderRadius: 'var(--radius-pill)' }}
                >
                  Nâng cấp Premium ngay <ArrowUpRight size={14} />
                </Link>
              </div>
            )}
          </Card>

          {/* Card 3: Guardrail Notice */}
          <Card className="ai-coach-panel" style={{ background: '#fffbeb', border: '1px dashed #fef3c7' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <ShieldAlert size={20} style={{ color: '#b45309', flexShrink: 0, marginTop: 2 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <h4 className="micro" style={{ fontWeight: 700, color: '#b45309', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Cảnh báo an toàn y tế</h4>
                <p className="micro" style={{ color: '#92400e', margin: 0, lineHeight: '18px', fontWeight: 500 }}>
                  Các thông tin dinh dưỡng được cung cấp bởi AI Coach chỉ mang tính chất tham khảo học tập, không thay thế cho lời khuyên chẩn đoán y khoa, chỉ định dùng thuốc hay phác đồ điều trị của bác sĩ điều trị và chuyên gia y tế chuyên môn.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
