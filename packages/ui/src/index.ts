// Shared components of Dauphine-Ey. Import the theme as well: @dauphine-ey/ui/theme.css
export { cx } from './cx';
export { Logo } from './components/Logo';
export {
  LOCALE_TAGS,
  NEEDS,
  UiProvider,
  directionOf,
  uiStrings,
  useUi,
  type NeedKey,
  type RequestStatus,
  type ScoreLevel,
  type UiLocale,
  type UiProviderProps,
  type UiStrings,
} from './i18n';
export { SCORE_THRESHOLDS, scoreLevel } from './score';
export {
  DEFAULT_COMFORT,
  TEXT_SIZES,
  applyComfortSettings,
  useComfortSettings,
  type ComfortSettings,
  type TextSize,
} from './comfort';

export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from './components/Button';
export { Card, type CardProps } from './components/Card';
export { ChatMessage, ChatThread, type ChatMessageProps, type ChatThreadProps } from './components/Chat';
export { ComfortPanel, type ComfortPanelProps } from './components/ComfortPanel';
export { NeedIcon, needIcons, type NeedIconProps } from './components/NeedIcon';
export { ScoreBadge, levelIcons, levelStyles, type ScoreBadgeProps } from './components/ScoreBadge';
export { ScoreMarker, type ScoreMarkerProps } from './components/ScoreMarker';
export { ScoreSummary, type ScoreSummaryProps } from './components/ScoreSummary';
export { StarRating, StarRatingInput, type StarRatingInputProps, type StarRatingProps } from './components/Stars';
export { StatusLabel, type StatusLabelProps } from './components/StatusLabel';
export { TextField, type TextFieldProps } from './components/TextField';
export { completeLogin } from './completeLogin';
