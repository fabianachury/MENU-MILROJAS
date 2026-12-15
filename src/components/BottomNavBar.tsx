import { Bike, LayoutGrid, MapPin, Phone } from 'lucide-react';
import type { Branch, CustomMenuButton } from '../types/menu';
import { normalizeExternalUrl } from '../utils/menuHelpers';
import { CustomMenuIcon, resolveCustomButtonWhatsappUrl } from './HeaderDropdownMenu';

export type BottomNavActiveKey = 'carta' | 'delivery' | 'contacts' | 'branches' | string;

interface BottomNavBarProps {
  branch: Branch;
  activeKey: BottomNavActiveKey;
  showCarta: boolean;
  showDelivery: boolean;
  deliveryLabel: string;
  showContacts: boolean;
  contactsLabel: string;
  showBranches: boolean;
  customButtons: CustomMenuButton[];
  onGoHome: () => void;
  onOpenDelivery: () => void;
  onOpenContacts: () => void;
  onOpenBranches: () => void;
  onOpenCustomInfo: (button: CustomMenuButton) => void;
}

function formatShortTabLabel(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) return '';
  if (trimmed === trimmed.toUpperCase() && trimmed.length > 3) {
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
  }
  return trimmed;
}

export function BottomNavBar({
  branch,
  activeKey,
  showCarta,
  showDelivery,
  deliveryLabel,
  showContacts,
  contactsLabel,
  showBranches,
  customButtons,
  onGoHome,
  onOpenDelivery,
  onOpenContacts,
  onOpenBranches,
  onOpenCustomInfo,
}: BottomNavBarProps) {
  const pinnedCustomButtons = customButtons.filter((btn) => {
    if (!btn.active || btn.showInBottomBar === false || !btn.label.trim()) return false;
    if (btn.actionType === 'info') return Boolean(btn.infoContent?.trim());
    if (btn.actionType === 'whatsapp') {
      return Boolean(resolveCustomButtonWhatsappUrl(btn, branch.whatsapp));
    }
    return Boolean(normalizeExternalUrl(btn.url));
  });

  const totalCount =
    (showCarta ? 1 : 0) +
    (showDelivery ? 1 : 0) +
    (showContacts ? 1 : 0) +
    (showBranches ? 1 : 0) +
    pinnedCustomButtons.length;

  if (totalCount === 0) return null;

  const tabClass = (isActive: boolean) =>
    `flex-1 min-w-[64px] max-w-[120px] flex flex-col items-center justify-center gap-1 px-1.5 py-2 transition cursor-pointer relative ${
      isActive ? 'text-[#F59A4E]' : 'text-[#E5D8C8]/85 hover:text-white'
    }`;

  return (
    <nav
      aria-label="Navegación rápida inferior"
      className="fixed bottom-0 inset-x-0 z-30 bg-[#1D100C]/98 backdrop-blur-md border-t border-[#E46F18]/25 text-[#E5D8C8] shadow-[0_-8px_28px_rgba(0,0,0,0.32)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="max-w-3xl mx-auto px-1.5 sm:px-4 h-16 flex items-stretch justify-around overflow-x-auto no-scrollbar">
        {showCarta && (
          <button
            type="button"
            onClick={onGoHome}
            className={tabClass(activeKey === 'carta')}
          >
            {activeKey === 'carta' && (
              <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#F59A4E]" />
            )}
            <LayoutGrid className="w-5 h-5 shrink-0" />
            <span className="text-[11px] font-medium leading-none truncate max-w-full">Carta</span>
          </button>
        )}

        {showDelivery && (
          <button
            type="button"
            onClick={onOpenDelivery}
            className={tabClass(activeKey === 'delivery')}
          >
            {activeKey === 'delivery' && (
              <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#F59A4E]" />
            )}
            <Bike className="w-5 h-5 shrink-0" />
            <span className="text-[11px] font-medium leading-none truncate max-w-full">
              {formatShortTabLabel(deliveryLabel)}
            </span>
          </button>
        )}

        {showContacts && (
          <button
            type="button"
            onClick={onOpenContacts}
            className={tabClass(activeKey === 'contacts')}
          >
            {activeKey === 'contacts' && (
              <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#F59A4E]" />
            )}
            <Phone className="w-5 h-5 shrink-0" />
            <span className="text-[11px] font-medium leading-none truncate max-w-full">
              {formatShortTabLabel(contactsLabel)}
            </span>
          </button>
        )}

        {showBranches && (
          <button
            type="button"
            onClick={onOpenBranches}
            className={tabClass(activeKey === 'branches')}
          >
            {activeKey === 'branches' && (
              <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#F59A4E]" />
            )}
            <MapPin className="w-5 h-5 shrink-0" />
            <span className="text-[11px] font-medium leading-none truncate max-w-full">Sedes</span>
          </button>
        )}

        {pinnedCustomButtons.map((btn) => {
          const shortLabel = formatShortTabLabel(btn.label);
          if (btn.actionType === 'info') {
            const isActive = activeKey === `custom-${btn.id}`;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onOpenCustomInfo(btn)}
                className={tabClass(isActive)}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#F59A4E]" />
                )}
                <CustomMenuIcon icon={btn.icon} className="w-5 h-5 shrink-0" />
                <span className="text-[11px] font-medium leading-none truncate max-w-full">
                  {shortLabel}
                </span>
              </button>
            );
          }

          const href =
            btn.actionType === 'whatsapp'
              ? resolveCustomButtonWhatsappUrl(btn, branch.whatsapp)
              : normalizeExternalUrl(btn.url);
          if (!href) return null;

          return (
            <a
              key={btn.id}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[64px] max-w-[120px] flex flex-col items-center justify-center gap-1 px-1.5 py-2 text-[#E5D8C8]/85 hover:text-[#F59A4E] transition cursor-pointer"
            >
              <CustomMenuIcon
                icon={btn.actionType === 'whatsapp' ? 'message' : btn.icon}
                className="w-5 h-5 shrink-0"
              />
              <span className="text-[11px] font-medium leading-none truncate max-w-full">
                {shortLabel}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
