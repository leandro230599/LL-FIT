import React from 'react';
import { X, Check, Palette, Moon, Sun } from 'lucide-react';
import type { ThemeId } from '../types';
import { APP_THEMES } from '../data/themes';

interface ThemePickerModalProps {
  isOpen: boolean;
  currentTheme: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
  onClose: () => void;
}

export const ThemePickerModal: React.FC<ThemePickerModalProps> = ({
  isOpen,
  currentTheme,
  onSelectTheme,
  onClose,
}) => {
  if (!isOpen) return null;

  const darkThemes = APP_THEMES.filter((t) => t.mode === 'dark');
  const lightThemes = APP_THEMES.filter((t) => t.mode === 'light');

  const renderGroup = (title: string, Icon: React.ComponentType<{ className?: string }>, items: typeof APP_THEMES) => (
    <div className="space-y-2.5">
      <p className="text-xs font-bold uppercase tracking-wider theme-muted flex items-center gap-1.5">
        <Icon className="w-3.5 h-3.5" />
        {title}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {items.map((t) => {
          const active = currentTheme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTheme(t.id)}
              className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                active
                  ? 'theme-accent-soft theme-accent-border ring-2 ring-[var(--accent)]/40'
                  : 'theme-soft hover:opacity-90'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Visual Color Preview Pill */}
                <div
                  className="w-11 h-11 rounded-xl border border-black/15 dark:border-white/15 p-1.5 flex flex-col justify-between shrink-0 shadow-inner"
                  style={{ backgroundColor: t.bgSwatch }}
                >
                  <div
                    className="w-full h-3.5 rounded-md"
                    style={{ backgroundColor: t.cardSwatch }}
                  />
                  <div className="flex gap-1">
                    <span
                      className="flex-1 h-2.5 rounded-full"
                      style={{ backgroundColor: t.accentSwatch }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: t.accent2Swatch }}
                    />
                  </div>
                </div>

                <div className="min-w-0">
                  <p className="font-bold text-sm theme-text truncate">{t.name}</p>
                  <p className="text-[11px] theme-muted truncate">{t.subtitle}</p>
                </div>
              </div>

              {active && (
                <span className="w-6 h-6 rounded-full theme-accent-solid flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Elegir tema visual"
        className="w-full sm:max-w-xl max-h-[88vh] theme-card border rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b theme-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl theme-accent-soft border flex items-center justify-center">
              <Palette className="w-4 h-4 theme-accent-text" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg theme-text leading-tight">
                Elegir Tema de LL FIT
              </h3>
              <p className="text-xs theme-muted">
                8 combinaciones de colores con lectura clara garantizada
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center theme-muted hover:opacity-80 theme-soft cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {renderGroup('Temas Oscuros', Moon, darkThemes)}
          {renderGroup('Temas Claros', Sun, lightThemes)}
        </div>
      </div>
    </div>
  );
};
