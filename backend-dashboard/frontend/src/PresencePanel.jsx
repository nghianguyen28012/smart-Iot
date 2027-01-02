import { presenceView, formatCountdown } from './presence-view.mjs';
import './PresencePanel.css';
import { Icon } from './DashboardUI';

function Meter({ value, maximum, type, label }) {
  const percent = Math.max(0, Math.min(100, value / maximum * 100));
  return (
    <div className={'cm-p-meter ' + (type === 'manual' ? 'cm-p-meter-manual' : '')}
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={maximum} aria-valuenow={value}>
      <div style={{ width: percent + '%' }} />
    </div>
  );
}

export default function PresencePanel({ state, online, isMock }) {
  const view = presenceView(state, online, isMock);
  const available = !['offline', 'missing'].includes(view.kind);
  return (
    <section className="cm-presence" aria-label="Giám sát hiện diện phòng học">
      <div className="cm-p-heading">
        <div className="cm-p-heading-brand">
          <span className="cm-icon-box"><Icon name="users" size={22}/></span>
          <div><h2>Hiện diện phòng học</h2>
          <div className="cm-p-subtitle">HC-SR501 · Duy trì 3 phút</div></div>
        </div>
        <span className={'cm-p-status cm-p-' + view.kind}><span className="cm-p-dot" />{view.title}</span>
      </div>
      {!available ? (
        <div className="cm-p-unavailable">
          <span>{view.hint}</span>
        </div>
      ) : (
        <>
          <div className="cm-p-grid">
            <div className="cm-p-tile">
              <span className="cm-p-label"><Icon name="activity" size={17}/> Tín hiệu PIR</span>
              <strong className="cm-p-reading">{view.pir}</strong>
              <span className="cm-p-note">{view.hint}</span>
            </div>
            <div className="cm-p-tile">
              <span className="cm-p-label"><Icon name="clock" size={17}/> Duy trì hiện diện</span>
              <strong className="cm-p-time">{formatCountdown(view.time)}</strong>
              {view.time !== null && <Meter value={view.time} maximum={180} label="Thời gian hiện diện còn lại" />}
              <span className="cm-p-note">Có chuyển động mới → trở lại 03:00</span>
            </div>
            <div className="cm-p-tile">
              <span className="cm-p-label"><Icon name="leaf" size={17}/> Tiết kiệm điện</span>
              <strong className={'cm-p-reading ' + (view.saving ? 'cm-p-green' : '')}>
                {view.saving ? 'Đang kích hoạt' : 'Chưa kích hoạt'}
              </strong>
              <span className="cm-p-note">{view.saving ? 'Tắt đèn và quạt ở AUTO. Cảm biến vẫn giám sát.' : view.manual ? 'Đang điều khiển thủ công.' : 'AUTO điều khiển theo nhiệt độ và ánh sáng.'}</span>
            </div>
          </div>
          {view.override && (
            <div className="cm-p-override">
              <div className="cm-p-override-text">
                <strong>MANUAL có thời hạn</strong>
                <span>Hết thời gian sẽ tự về AUTO.</span>
              </div>
              <div className="cm-p-override-counter">
                <strong className="cm-p-time">{formatCountdown(view.overrideTime)}</strong>
                <Meter value={view.overrideTime} maximum={300} type="manual" label="Thời gian MANUAL còn lại" />
              </div>
            </div>
          )}
          <div className="cm-p-footer">
            <Icon name="shield" size={16}/> MQ135 vẫn giám sát; cảnh báo email không phụ thuộc PIR.
          </div>
        </>
      )}
    </section>
  );
}
