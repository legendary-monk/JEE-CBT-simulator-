export type GlassTempo = 'default' | 'quick';

let currentTempo: GlassTempo = 'quick';

export function setGlassTempo(tempo: GlassTempo): void {
  currentTempo = tempo;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.glassTempo = tempo;
  }
}

export function glassTempo(): GlassTempo {
  return currentTempo;
}

export { GlassButton, type GlassButtonProps, type GlassButtonSize } from './glass-button';
export { GlassTabs, type GlassTabsProps, type GlassTabOption } from './glass-tabs';
export {
  GlassSlideToConfirm,
  type GlassSlideToConfirmProps,
  type GlassSlideState,
  type GlassSlideSize,
} from './glass-slide-to-confirm';
export {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  type GlassButtonGroupProps,
  type GlassButtonGroupItemProps,
  type GlassButtonGroupSize,
  type GlassButtonGroupOrientation,
} from './glass-button-group';
