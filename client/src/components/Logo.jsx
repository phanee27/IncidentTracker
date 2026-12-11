import logo from '../assets/logo.svg';

export default function Logo({ light = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src={logo} alt="" className="h-8 w-8" />
      <span className={`text-[15px] font-semibold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Incident Tracker
      </span>
    </div>
  );
}
