import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Database, HeartPulse, LockKeyhole, Mail, ShieldCheck, Trash2 } from 'lucide-react';

const supportEmail = 'support@nutriplan.vn';
const lastUpdated = '14/06/2026';

const collectedDataGroups = [
  {
    title: 'Thông tin tài khoản',
    items: ['Họ tên', 'Địa chỉ email', 'Thông tin đăng nhập và xác thực tài khoản']
  },
  {
    title: 'Dữ liệu sức khỏe và thể chất',
    items: [
      'Chiều cao, cân nặng, tuổi, giới tính',
      'Mức độ vận động, mục tiêu dinh dưỡng như giảm cân, duy trì cân nặng hoặc tăng cơ',
      'Dị ứng thực phẩm, món ăn hoặc nguyên liệu không thích, hạn chế ăn uống do người dùng tự nhập'
    ]
  },
  {
    title: 'Dữ liệu sử dụng ứng dụng',
    items: [
      'Thực đơn đã tạo, món ăn đã lưu, danh sách đi chợ và nguyên liệu người dùng nhập trong tính năng Có gì nấu nấy',
      'Nội dung câu hỏi và phản hồi khi sử dụng AI Coach',
      'Thông tin gói dịch vụ, hạn mức sử dụng và trạng thái Premium'
    ]
  }
];

const thirdPartyServices = [
  'Supabase/PostgreSQL để lưu trữ cơ sở dữ liệu ứng dụng',
  'Azure App Service để vận hành API backend',
  'Google Gemini để hỗ trợ tính năng AI Coach',
  'Cloudinary để lưu trữ và phân phối hình ảnh món ăn',
  'payOS cho thanh toán Premium trên web',
  'Gmail SMTP để gửi email xác thực tài khoản và đặt lại mật khẩu'
];

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="privacy-page">
      <header className="privacy-header">
        <div className="privacy-header__wrap">
          <Link to="/" className="privacy-brand" aria-label="Về trang chủ NutriPlan">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17.5 22 22 17.5 22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M12 22C12 22 15 15 12 12C9 9 12 2 12 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M12 12C12 12 18 10 20 12C22 14 20 17 18 17C16 17 12 12 12 12Z" fill="var(--aloe-10)" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span>NutriPlan</span>
          </Link>

          <Link to="/" className="privacy-back-link">
            <ArrowLeft size={16} />
            Trang chủ
          </Link>
        </div>
      </header>

      <main className="privacy-main">
        <section className="privacy-hero">
          <span className="privacy-eyebrow">Chính sách quyền riêng tư</span>
          <h1>NutriPlan bảo vệ dữ liệu cá nhân và dữ liệu sức khỏe của bạn</h1>
          <p>
            Chính sách này giải thích cách NutriPlan thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu khi bạn sử dụng ứng dụng web và mobile của chúng tôi.
          </p>
          <div className="privacy-meta">
            <span>Cập nhật lần cuối: {lastUpdated}</span>
            <span>Áp dụng cho NutriPlan Web và NutriPlan Mobile</span>
          </div>
        </section>

        <section className="privacy-section">
          <div className="privacy-section__icon">
            <Database size={22} />
          </div>
          <div className="privacy-section__content">
            <h2>1. Thông tin chúng tôi thu thập</h2>
            <p>
              NutriPlan chỉ thu thập những dữ liệu cần thiết để tạo tài khoản, cá nhân hóa thực đơn và vận hành các tính năng chính của ứng dụng.
            </p>
            <div className="privacy-data-grid">
              {collectedDataGroups.map((group) => (
                <div className="privacy-data-card" key={group.title}>
                  <h3>{group.title}</h3>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="privacy-section">
          <div className="privacy-section__icon">
            <HeartPulse size={22} />
          </div>
          <div className="privacy-section__content">
            <h2>2. Cách chúng tôi sử dụng dữ liệu</h2>
            <p>
              Chúng tôi sử dụng dữ liệu trên cho mục đích cung cấp chức năng của ứng dụng, bao gồm tính kcal, macro, TDEE, BMI, gợi ý thực đơn cá nhân hóa, đổi món phù hợp, tạo danh sách đi chợ và hỗ trợ trả lời câu hỏi dinh dưỡng qua AI Coach.
            </p>
            <p>
              NutriPlan không thay thế bác sĩ hoặc chuyên gia dinh dưỡng. Các thông tin, phân tích và gợi ý trong ứng dụng chỉ mang tính tham khảo, hỗ trợ người dùng xây dựng thói quen ăn uống lành mạnh hơn.
            </p>
          </div>
        </section>

        <section className="privacy-section">
          <div className="privacy-section__icon">
            <ShieldCheck size={22} />
          </div>
          <div className="privacy-section__content">
            <h2>3. Chia sẻ dữ liệu và dịch vụ bên thứ ba</h2>
            <p className="privacy-strong-note">
              Chúng tôi không bán, cho thuê hoặc chia sẻ dữ liệu cá nhân hay dữ liệu sức khỏe của bạn cho bất kỳ bên thứ ba nào vì mục đích quảng cáo hoặc tiếp thị.
            </p>
            <p>
              Để vận hành ứng dụng, NutriPlan có thể xử lý dữ liệu thông qua các nhà cung cấp hạ tầng và dịch vụ kỹ thuật sau:
            </p>
            <ul className="privacy-list">
              {thirdPartyServices.map((service) => (
                <li key={service}>{service}</li>
              ))}
            </ul>
            <p>
              Các dịch vụ này được sử dụng nhằm lưu trữ, xử lý, bảo mật, thanh toán hoặc gửi thông báo phục vụ trực tiếp cho chức năng của ứng dụng.
            </p>
          </div>
        </section>

        <section className="privacy-section">
          <div className="privacy-section__icon">
            <LockKeyhole size={22} />
          </div>
          <div className="privacy-section__content">
            <h2>4. Lưu trữ và bảo mật</h2>
            <p>
              Dữ liệu được truyền tải qua kết nối bảo mật HTTPS và được lưu trữ trên các dịch vụ đám mây phục vụ vận hành NutriPlan. Chúng tôi áp dụng các biện pháp hợp lý để hạn chế truy cập trái phép, mất mát hoặc sử dụng sai mục đích.
            </p>
            <p>
              Người dùng có trách nhiệm bảo mật thông tin đăng nhập của mình và thông báo cho NutriPlan nếu nghi ngờ tài khoản bị truy cập trái phép.
            </p>
          </div>
        </section>

        <section className="privacy-section privacy-section--highlight">
          <div className="privacy-section__icon">
            <Trash2 size={22} />
          </div>
          <div className="privacy-section__content">
            <h2>5. Xóa tài khoản và dữ liệu</h2>
            <p>
              Bạn có toàn quyền quản lý dữ liệu của mình. Bất cứ lúc nào, bạn có thể yêu cầu xóa tài khoản và dữ liệu liên quan bằng một trong các cách sau:
            </p>
            <ul className="privacy-list">
              <li>Sử dụng tính năng xóa tài khoản trong phần Cài đặt hoặc Hồ sơ của ứng dụng khi tính năng này khả dụng.</li>
              <li>Gửi email yêu cầu xóa dữ liệu đến <a href={`mailto:${supportEmail}`}>{supportEmail}</a> bằng địa chỉ email đã đăng ký tài khoản NutriPlan.</li>
            </ul>
            <p>
              Sau khi xác minh yêu cầu hợp lệ, chúng tôi sẽ tiến hành xóa hoặc ẩn danh dữ liệu tài khoản khỏi hệ thống trong phạm vi pháp luật và yêu cầu vận hành cho phép. Một số dữ liệu giao dịch có thể được lưu giữ trong thời gian cần thiết để tuân thủ nghĩa vụ kế toán, bảo mật hoặc giải quyết tranh chấp.
            </p>
          </div>
        </section>

        <section className="privacy-section">
          <div className="privacy-section__icon">
            <Mail size={22} />
          </div>
          <div className="privacy-section__content">
            <h2>6. Liên hệ</h2>
            <p>
              Nếu bạn có câu hỏi về chính sách quyền riêng tư, cách NutriPlan xử lý dữ liệu hoặc muốn yêu cầu xóa tài khoản, vui lòng liên hệ:
            </p>
            <a className="privacy-contact" href={`mailto:${supportEmail}`}>
              {supportEmail}
            </a>
          </div>
        </section>
      </main>
    </div>
  );
};
