import { summarizeHistory } from './dashboard-stats.mjs';

const paths = {
  monitor: <><rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 21h8M12 16v5M6 10h3l2-3 2 5 2-2h3"/></>,
  wifi: <><path d="M2 8.8a16 16 0 0 1 20 0M5 12.5a11 11 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="20" r=".8" fill="currentColor"/></>,
  thermometer: <><path d="M14 14.5V5a2 2 0 0 0-4 0v9.5a4.5 4.5 0 1 0 4 0Z"/><path d="M12 9v8"/><circle cx="12" cy="18.5" r="1.4" fill="currentColor"/></>,
  droplet: <path d="M12 3c3 4.4 7 8.6 7 12a7 7 0 0 1-14 0c0-3.4 4-7.6 7-12Z M9 16.5a3 3 0 0 0 3 3"/>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
  air: <><path d="M3 8h12a3 3 0 1 0-3-3M3 12h16a2.5 2.5 0 1 1-2.5 2.5M3 16h9a3 3 0 1 1-3 3"/></>,
  bulb: <><path d="M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0l-1 2H9Z"/><path d="M12 2v1M3 6l1 1m16-1-1 1"/></>,
  fan: <><circle cx="12" cy="12" r="2"/><path d="M10 10C3 9 4 2 9 3c3 .5 3.6 4.5 3 7m2 0c4-5 10-1 8 3-1.6 3-5 2-8.3.5M12 14c2 6-3 10-6 6-2-3 1-5.5 4-7"/></>,
  auto: <><path d="M4 10a8 8 0 0 1 13-5l3 3M20 3v5h-5M20 14a8 8 0 0 1-13 5l-3-3M4 21v-5h5"/></>,
  manual: <><path d="M8 12V5a2 2 0 0 1 4 0v5m0-1h1a2 2 0 0 1 2 2v1m0-2h1a2 2 0 0 1 2 2v1m0-2h1a2 2 0 0 1 2 2v2c0 4-2 6-6 6h-3c-2 0-3-1-4-3l-4-5a2 2 0 0 1 3-2l1 1"/></>,
  power: <><path d="M12 2v10M6 5a9 9 0 1 0 12 0"/></>,
  off: <><circle cx="12" cy="12" r="8"/><path d="M9 12h6"/></>,
  chart: <><path d="M3 3v18h18M6 15l5-6 4 4 6-7"/><path d="M17 6h4v4"/></>,
  events: <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 12h6M9 17h6"/></>,
  users: <><circle cx="10" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v3M17 4a3 3 0 0 1 0 6m2 2a5 5 0 0 1 2 5v3"/></>,
  logout: <><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m-1-8h12m-4-4 4 4-4 4"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>,
  leaf: <><path d="M20 4C11 3 4 8 4 15a5 5 0 0 0 5 5c7 0 12-7 11-16ZM4 20l10-10"/></>,
  activity: <path d="M2 12h5l3-7 4 14 3-7h5"/>,
  shield: <><path d="m12 3 8 3v6c0 4-3.5 7.5-8 9-4.5-1.5-8-5-8-9V6Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></>,
};
export function Icon({ name, size = 20, className = '' }) {
  return <svg className={'cm-icon '+className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]}</svg>;
}
const number = value => Number.isFinite(value) ? value.toFixed(1) : '—';
function MetricCard({ label, icon, tone, value, unit, detail, metric }) {
  return <article className={'cm-metric cm-tone-'+tone}>
    <div className="cm-metric-head"><span className="cm-icon-box"><Icon name={icon} size={22}/></span><h3>{label}</h3></div>
    <div className="cm-metric-value">{value}<span>{unit}</span></div>
    <div className="cm-metric-detail">{detail}</div>
    {metric && <div className="cm-metric-average">
      <div><span>Trung bình</span><strong>{number(metric.value)}{metric.value !== null && <small> {unit}</small>}</strong></div>
      <span className="cm-metric-count">{metric.count > 0 ? metric.count+' mẫu hợp lệ' : 'Chưa có mẫu hợp lệ'}</span>
    </div>}
  </article>;
}
export function SensorOverview({ state, history, airInfo }) {
  const summary = summarizeHistory(history);
  const airTone = state?.airStatus === 'ALERT' ? 'danger' : state?.airStatus === 'PENDING' ? 'amber' : state?.airStatus === 'HIGH' ? 'green' : 'slate';
  return <section aria-label="Thông số môi trường" className="cm-section">
    <div className="cm-section-heading"><h2>Thông số môi trường</h2><span>Trung bình từ tối đa 100 mẫu lịch sử đã lưu</span></div>
    <div className="cm-metrics-grid">
      <MetricCard label="Nhiệt độ" icon="thermometer" tone="coral" value={number(state?.temperature)} unit="°C" detail="AUTO quạt: ≥25°C bật · ≤24°C tắt" metric={summary.temperature}/>
      <MetricCard label="Độ ẩm" icon="droplet" tone="blue" value={number(state?.humidity)} unit="%" detail="Độ ẩm không khí hiện tại" metric={summary.humidity}/>
      <MetricCard label="Ánh sáng" icon="sun" tone="amber" value={state ? state.ldr : '—'} unit="ADC" detail={state ? (state.dark ? 'Tối · AUTO: ≥700 bật / ≤600 tắt' : 'Sáng · AUTO: ≥700 bật / ≤600 tắt') : 'Chưa có dữ liệu'}/>
      <article className={'cm-metric cm-tone-'+airTone}>
        <div className="cm-metric-head"><span className="cm-icon-box"><Icon name="air" size={22}/></span><h3>Chất lượng không khí</h3></div>
        <div className="cm-air-label">MQ135 · D0</div>
        <span className="cm-air-badge">{state?.airStatus || '—'}</span>
        <div className="cm-metric-detail">{state ? airInfo.text : 'Chưa có dữ liệu'}</div>
      </article>
    </div>
  </section>;
}
function DeviceControl({ label, icon, value, isManual, canControl, onCommand, offCommand, sendCommand }) {
  const active = value === true;
  return <div className={'cm-device'+(active ? ' cm-device-on' : '')}>
    <div className="cm-device-info"><span className="cm-icon-box"><Icon name={icon} size={24}/></span><div><h3>{label}</h3><span className={'cm-device-state'+(active ? ' cm-is-on' : '')}><i/>{value === undefined || value === null ? 'Chưa có dữ liệu' : active ? 'Đang bật' : 'Đang tắt'}</span></div></div>
    <div className="cm-switch-group">
      <button type="button" className={'cm-switch cm-switch-on'+(active ? ' cm-selected' : '')} aria-label={'Bật '+label.toLowerCase()} aria-pressed={active} disabled={!canControl || !isManual || value === true} onClick={()=>sendCommand(onCommand)}><Icon name="power" size={17}/> Bật</button>
      <button type="button" className={'cm-switch cm-switch-off'+(value === false ? ' cm-selected' : '')} aria-label={'Tắt '+label.toLowerCase()} aria-pressed={value === false} disabled={!canControl || !isManual || !value} onClick={()=>sendCommand(offCommand)}><Icon name="off" size={17}/> Tắt</button>
    </div>
  </div>;
}
export function ControlPanel({ state, isManual, canControl, pendingCmd, cmdMsg, sendCommand }) {
  return <section className="cm-panel cm-control" aria-label="Điều khiển thiết bị">
    <div className="cm-section-heading"><h2>Điều khiển thiết bị</h2><span>{isManual ? 'Điều khiển thủ công' : 'Tự động theo cảm biến'}</span></div>
    <div className="cm-mode-group">
      <button type="button" className={'cm-mode'+(state?.mode === 'AUTO' ? ' cm-mode-selected' : '')} aria-pressed={state?.mode === 'AUTO'} disabled={!canControl || state?.mode === 'AUTO'} onClick={()=>sendCommand('AUTO')}><Icon name="auto"/> <span>AUTO<small>Tự động</small></span></button>
      <button type="button" className={'cm-mode'+(state?.mode === 'MANUAL' ? ' cm-mode-selected' : '')} aria-pressed={state?.mode === 'MANUAL'} disabled={!canControl || state?.mode === 'MANUAL'} onClick={()=>sendCommand('MANUAL')}><Icon name="manual"/> <span>MANUAL<small>Thủ công</small></span></button>
    </div>
    <div className="cm-devices-grid">
      <DeviceControl label="Đèn" icon="bulb" value={state?.led} isManual={isManual} canControl={canControl} onCommand="LED_ON" offCommand="LED_OFF" sendCommand={sendCommand}/>
      <DeviceControl label="Quạt" icon="fan" value={state?.fan} isManual={isManual} canControl={canControl} onCommand="FAN_ON" offCommand="FAN_OFF" sendCommand={sendCommand}/>
    </div>
    <div className="cm-control-feedback" role="status">
      {pendingCmd ? <><span className="cm-spinner"/> {cmdMsg || 'Đang chờ thiết bị xác nhận...'}</> : cmdMsg || (!canControl ? 'Chờ thiết bị trực tuyến.' : isManual ? 'Chọn Bật hoặc Tắt để điều khiển.' : 'Chuyển sang MANUAL để điều khiển trực tiếp.')}
    </div>
  </section>;
}
