import { format } from 'date-fns';

export function Topbar() {
  const today = format(new Date(), 'dd MMM');

  return (
    <header className="px-6 py-5 flex items-center justify-between border-b border-border-subtle bg-bg-sidebar">
      <div className="flex items-center text-sm font-medium">
        <span className="text-text-muted">Dashboard</span>
        <span className="mx-2 text-text-muted">/</span>
        <span className="text-text-bright">Shipment map</span>
      </div>

      <div className="flex items-center text-xs font-mono text-text-muted hidden sm:flex">
        <span>Today {today}</span>
        <span className="mx-2">•</span>
        <span>16°</span>
      </div>
    </header>
  );
}
