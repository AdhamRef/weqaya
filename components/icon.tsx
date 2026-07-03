import {
  Baby,
  Building2,
  Bug,
  Clapperboard,
  Dice5,
  EthernetPort,
  Gamepad2,
  Globe,
  GraduationCap,
  HelpCircle,
  Info,
  Laptop,
  Lock,
  MessageCircle,
  Monitor,
  Network,
  Plus,
  Router,
  Save,
  Scale,
  Settings,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Sprout,
  SquarePen,
  Swords,
  TabletSmartphone,
  Terminal,
  User,
  Users,
  Wifi,
  Wrench,
  Zap,
  type LucideProps,
} from "lucide-react";

/**
 * Renders a lucide icon from a string name. Keeps our data files (questionnaire
 * options, provider catalog) free of component imports while still tree-shaking
 * to only the icons we actually use.
 */
const REGISTRY = {
  User,
  Baby,
  GraduationCap,
  Users,
  Building2,
  ShieldOff,
  Bug,
  Swords,
  Dice5,
  MessageCircle,
  Gamepad2,
  Clapperboard,
  ShieldCheck,
  Lock,
  Zap,
  Scale,
  Sprout,
  Wrench,
  Terminal,
  Router,
  Monitor,
  Laptop,
  Smartphone,
  TabletSmartphone,
  Wifi,
  Network,
  EthernetPort,
  Info,
  Settings,
  Plus,
  Save,
  Globe,
  SquarePen,
} as const;

export type IconName = keyof typeof REGISTRY;

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const Cmp = REGISTRY[name as IconName] ?? HelpCircle;
  return <Cmp {...props} />;
}
