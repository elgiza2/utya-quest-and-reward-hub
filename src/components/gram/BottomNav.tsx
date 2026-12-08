import { Link, useLocation } from '@tanstack/react-router';
import { Gamepad2, Gem, ListChecks, ShoppingBag, WalletCards, Menu, X, Users, House } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { haptic } from '@/lib/telegram';
const items = [
  { to: '/' as const, label: 'Home', Icon: House },
  { to: '/games' as const, label: 'Games', Icon: Gamepad2 },
  { to: '/tasks' as const, label: 'Tasks', Icon: ListChecks },
  { to: '/servers' as const, label: 'NFTs', Icon: Gem },
  { to: '/shop' as const, label: 'Shop', Icon: ShoppingBag },
  { to: '/wallet' as const, label: 'Wallet', Icon: WalletCards },
  { to: '/refer' as const, label: 'Invite', Icon: Users },
];
export function BottomNav() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const capsule = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !capsule.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        capsule.current?.querySelector<HTMLButtonElement>('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  return <>
    <header className="editorial-topbar"><div className="editorial-topbar-inner">
      <Link to="/" className="editorial-brand">STONE<span>.</span></Link>
    </div></header>
    <div className="stone-dock-wrap"><div ref={capsule} className="stone-dock stone-capsule" data-open={open}>
      <div className="capsule-reveal" inert={!open} aria-hidden={!open}>
        <nav id="capsule-pages" aria-label="Quick navigation"><ul>{items.map(({ to, label, Icon }) => <li key={to}><Link to={to} data-status={pathname === to ? 'active' : 'inactive'} aria-current={pathname === to ? 'page' : undefined} onClick={() => { haptic('light'); setOpen(false); }}><Icon/><span>{label}</span></Link></li>)}</ul></nav>
      </div>
      <Button variant="ghost" size="icon" className="capsule-toggle" title={open ? 'Close navigation' : 'Open navigation'} aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="capsule-pages" onClick={() => { haptic('light'); setOpen(!open); }}>{open ? <X/> : <Menu/>}</Button>
    </div></div>
  </>;
}
