import { Icon } from '../../base/ui/icon.tsx';

export function ChevronLeft() {
  return (
    <Icon>
      <path d="m15 18-6-6 6-6" />
    </Icon>
  );
}

export function ChevronRight() {
  return (
    <Icon>
      <path d="m9 18 6-6-6-6" />
    </Icon>
  );
}

export function ChevronsLeft() {
  return (
    <Icon>
      <path d="m11 17-5-5 5-5M18 17l-5-5 5-5" />
    </Icon>
  );
}

export function Plus() {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function MoreIcon() {
  return (
    <Icon className="size-4">
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </Icon>
  );
}

export function CloseIcon() {
  return (
    <Icon className="size-3.5">
      <circle cx="9" cy="12" r="6" />
      <circle cx="15" cy="12" r="6" />
    </Icon>
  );
}

export function VideoGoneIcon() {
  return (
    <Icon className="size-3.5">
      <path d="M10 6h5v4.5l5-3v9M15 15v3H4V6h1M3 3l18 18" />
    </Icon>
  );
}

export function ImageGoneIcon() {
  return (
    <Icon className="size-3.5">
      <path d="M8 5h12v12M4 8v11h12M4 16l4-4 7 7M3 3l18 18" />
    </Icon>
  );
}

export function CustomizedIcon() {
  return (
    <Icon className="size-3.5">
      <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />
    </Icon>
  );
}
