import * as Icons from "lucide-react";
export function IconPlaceholder({lucide,tabler,hugeicons,phosphor,remixicon,...props}){const Icon=Icons[lucide]||Icons.ChevronDown;return <Icon {...props}/>;}
