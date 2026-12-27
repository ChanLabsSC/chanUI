export { t, setMessages, en, fr, type Messages } from './i18n';
export { enter, exit, duration, easing } from './motion';
export { toast, updateToast, dismiss, toasts, type Tone, type ToastInput } from './toasts.svelte';

// Actions et saisie
export { default as Button } from './components/Button.svelte';
export { default as Spinner } from './components/Spinner.svelte';
export { default as TextField } from './components/TextField.svelte';
export { default as TextArea } from './components/TextArea.svelte';
export { default as Select } from './components/Select.svelte';
export { default as Checkbox } from './components/Checkbox.svelte';
export { default as Radio } from './components/Radio.svelte';
export { default as Switch } from './components/Switch.svelte';

// Retours
export { default as Toaster } from './components/Toaster.svelte';
export { default as Alert } from './components/Alert.svelte';
export { default as Badge } from './components/Badge.svelte';
export { default as ProgressBar } from './components/ProgressBar.svelte';
export { default as Skeleton } from './components/Skeleton.svelte';
export { default as Tooltip } from './components/Tooltip.svelte';
export { default as EmptyState } from './components/EmptyState.svelte';

// Navigation
export { default as TopBar } from './components/TopBar.svelte';
export { default as Sidebar, type SidebarItem } from './components/Sidebar.svelte';
export { default as Tabs } from './components/Tabs.svelte';
export { default as Segmented } from './components/Segmented.svelte';
export { default as Breadcrumb } from './components/Breadcrumb.svelte';
export { default as Pagination } from './components/Pagination.svelte';
export { default as Menu, type MenuItem } from './components/Menu.svelte';
export { default as Modal } from './components/Modal.svelte';
export { default as CommandPalette, type Command, type CommandGroup } from './components/CommandPalette.svelte';

// Contenu
export { default as Card } from './components/Card.svelte';
export { default as List } from './components/List.svelte';
export { default as Avatar } from './components/Avatar.svelte';
export { default as AvatarGroup } from './components/AvatarGroup.svelte';
export { default as Table } from './components/Table.svelte';

// Composants avancés
export { default as Accordion, type AccordionItem } from './components/Accordion.svelte';
export { default as ChatBubble } from './components/ChatBubble.svelte';
export { default as DropZone, type Upload } from './components/DropZone.svelte';
export { default as AudioPlayer } from './components/AudioPlayer.svelte';

// Données
export { gaugeLevel, sparkPath, diffLines, type GaugeLevel, type DiffLine } from './data';
export { default as LogViewer, type LogEntry, type LogLevel } from './components/LogViewer.svelte';
export { default as StatCard } from './components/StatCard.svelte';
export { default as Gauge } from './components/Gauge.svelte';
export { default as FileTree, type TreeNode } from './components/FileTree.svelte';
export { default as DiffViewer } from './components/DiffViewer.svelte';

// Saisies
export { addDays, addMonths, monthGrid, snap, move, type Day } from './inputs';
export { default as DatePicker } from './components/DatePicker.svelte';
export { default as TimeField } from './components/TimeField.svelte';
export { default as Stepper } from './components/Stepper.svelte';
export { default as Slider } from './components/Slider.svelte';
export { default as TagInput } from './components/TagInput.svelte';
export { default as SortableList } from './components/SortableList.svelte';

// Pages et mobile
export { default as StatusPage, type StatusKind } from './components/StatusPage.svelte';
export { default as WelcomeScreen } from './components/WelcomeScreen.svelte';
export { default as ContextMenu } from './components/ContextMenu.svelte';
export { default as BottomTabs, type BottomTab } from './components/BottomTabs.svelte';
export { default as BottomSheet } from './components/BottomSheet.svelte';
export { default as Tour, type TourStep } from './components/Tour.svelte';
export { default as QrPairing } from './components/QrPairing.svelte';

// Library
export { default as MediaCard } from './components/MediaCard.svelte';
export { default as Combobox } from './components/Combobox.svelte';
export { default as FilterChips } from './components/FilterChips.svelte';
export { default as VirtualList } from './components/VirtualList.svelte';

// Structure
export { confirm, type ConfirmInput } from './confirm.svelte';
export { default as AppShell } from './components/AppShell.svelte';
export { default as Form } from './components/Form.svelte';
export { default as ConfirmDialog } from './components/ConfirmDialog.svelte';
export { default as SettingGroup } from './components/SettingGroup.svelte';
export { default as SettingRow } from './components/SettingRow.svelte';

// Media
export { parseLrc, currentLine, clock, type LyricLine } from './media';
export { accentFromImage, applyAccent, dominantColor, readableAccent, type Rgb } from './accent';
export { default as NowPlayingBar, type QueueTrack } from './components/NowPlayingBar.svelte';
export { default as Lyrics } from './components/Lyrics.svelte';
export { default as Lightbox } from './components/Lightbox.svelte';

// Remote control and gamepad
export { startSpatialNavigation, type SpatialOptions } from './spatial';
