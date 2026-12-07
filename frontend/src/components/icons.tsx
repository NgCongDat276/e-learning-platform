import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BadgeCheck, Ban, Bell, Book, BookOpen, Calendar, ChartColumn, ChartLine, ChartPie, Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleHelp, CircleMinus, CirclePlay, CircleX, ClipboardCheck, ClipboardList, Clock, CloudUpload, Code, Compass, Copy, CreditCard, Crown, Database, DollarSign, Download, ExternalLink, Eye, FileCheck, FilePlus, FileText, Filter, Flame, Folder, FolderOpen, Globe, GraduationCap, History, Home, IdCard, Image, Inbox, Info, Landmark, Layers, LayoutDashboard, LayoutGrid, Link2, List, Lock, LogIn, LogOut, Mail, Menu, MessageCircle, MessageSquare, Moon, PanelLeftClose, PanelLeftOpen, Pencil, Percent, Plus, QrCode, RefreshCw, Rocket, RotateCw, Save, Search, SearchX, Send, Settings, Shield, ShieldCheck, ShoppingCart, Sun, Target, Trash2, TrendingDown, TrendingUp, TriangleAlert, Trophy, Undo2, Upload, User, UserPlus, Users, Wallet, Zap } from 'lucide-react';
import type { LucideIcon, LucideProps } from 'lucide-react';

export interface IconProps extends LucideProps {
  spin?: boolean;
}

/** Sizes to the surrounding font-size (like antd icons) and takes the text color. */
const createIcon = (Glyph: LucideIcon, filled = false) => {
  const Icon = ({ spin, className, style, ...rest }: IconProps) => (
    <Glyph
      size="1em"
      aria-hidden
      fill={filled ? 'currentColor' : 'none'}
      className={spin ? `icon-spin ${className ?? ''}`.trim() : className}
      style={{ verticalAlign: '-0.125em', flexShrink: 0, ...style }}
      {...rest}
    />
  );
  return Icon;
};

export const ArrowDownIcon = createIcon(ArrowDown);
export const ArrowLeftIcon = createIcon(ArrowLeft);
export const ArrowRightIcon = createIcon(ArrowRight);
export const ArrowUpIcon = createIcon(ArrowUp);
export const BadgeCheckIcon = createIcon(BadgeCheck);
export const BanIcon = createIcon(Ban);
export const BellIcon = createIcon(Bell);
export const BookIcon = createIcon(Book);
export const BookOpenIcon = createIcon(BookOpen);
export const CalendarIcon = createIcon(Calendar);
export const ChartColumnIcon = createIcon(ChartColumn);
export const ChartLineIcon = createIcon(ChartLine);
export const ChartPieIcon = createIcon(ChartPie);
export const CheckIcon = createIcon(Check);
export const ChevronDownIcon = createIcon(ChevronDown);
export const ChevronLeftIcon = createIcon(ChevronLeft);
export const ChevronRightIcon = createIcon(ChevronRight);
export const CircleCheckIcon = createIcon(CircleCheck);
export const CircleHelpIcon = createIcon(CircleHelp);
export const CircleMinusIcon = createIcon(CircleMinus);
export const CirclePlayFilledIcon = createIcon(CirclePlay, true);
export const CirclePlayIcon = createIcon(CirclePlay);
export const CircleXIcon = createIcon(CircleX);
export const ClipboardCheckIcon = createIcon(ClipboardCheck);
export const ClipboardListIcon = createIcon(ClipboardList);
export const ClockIcon = createIcon(Clock);
export const CloudUploadIcon = createIcon(CloudUpload);
export const CodeIcon = createIcon(Code);
export const CompassIcon = createIcon(Compass);
export const CopyIcon = createIcon(Copy);
export const CreditCardIcon = createIcon(CreditCard);
export const CrownIcon = createIcon(Crown);
export const DatabaseIcon = createIcon(Database);
export const DollarSignIcon = createIcon(DollarSign);
export const DownloadIcon = createIcon(Download);
export const ExternalLinkIcon = createIcon(ExternalLink);
export const EyeIcon = createIcon(Eye);
export const FileCheckIcon = createIcon(FileCheck);
export const FilePlusIcon = createIcon(FilePlus);
export const FileTextIcon = createIcon(FileText);
export const FilterIcon = createIcon(Filter);
export const FlameFilledIcon = createIcon(Flame, true);
export const FlameIcon = createIcon(Flame);
export const FolderIcon = createIcon(Folder);
export const FolderOpenIcon = createIcon(FolderOpen);
export const GlobeIcon = createIcon(Globe);
export const GraduationCapIcon = createIcon(GraduationCap);
export const HistoryIcon = createIcon(History);
export const HomeIcon = createIcon(Home);
export const IdCardIcon = createIcon(IdCard);
export const ImageIcon = createIcon(Image);
export const InboxIcon = createIcon(Inbox);
export const InfoIcon = createIcon(Info);
export const LandmarkIcon = createIcon(Landmark);
export const LayersIcon = createIcon(Layers);
export const LayoutDashboardIcon = createIcon(LayoutDashboard);
export const LayoutGridIcon = createIcon(LayoutGrid);
export const Link2Icon = createIcon(Link2);
export const ListIcon = createIcon(List);
export const LockIcon = createIcon(Lock);
export const LogInIcon = createIcon(LogIn);
export const LogOutIcon = createIcon(LogOut);
export const MailIcon = createIcon(Mail);
export const MenuIcon = createIcon(Menu);
export const MessageCircleIcon = createIcon(MessageCircle);
export const MessageSquareIcon = createIcon(MessageSquare);
export const MoonIcon = createIcon(Moon);
export const PanelLeftCloseIcon = createIcon(PanelLeftClose);
export const PanelLeftOpenIcon = createIcon(PanelLeftOpen);
export const PencilIcon = createIcon(Pencil);
export const PercentIcon = createIcon(Percent);
export const PlusIcon = createIcon(Plus);
export const QrCodeIcon = createIcon(QrCode);
export const RefreshCwIcon = createIcon(RefreshCw);
export const RocketIcon = createIcon(Rocket);
export const RotateCwIcon = createIcon(RotateCw);
export const SaveIcon = createIcon(Save);
export const SearchIcon = createIcon(Search);
export const SearchXIcon = createIcon(SearchX);
export const SendIcon = createIcon(Send);
export const SettingsIcon = createIcon(Settings);
export const ShieldCheckIcon = createIcon(ShieldCheck);
export const ShieldIcon = createIcon(Shield);
export const ShoppingCartIcon = createIcon(ShoppingCart);
export const SunIcon = createIcon(Sun);
export const TargetIcon = createIcon(Target);
export const Trash2Icon = createIcon(Trash2);
export const TrendingDownIcon = createIcon(TrendingDown);
export const TrendingUpIcon = createIcon(TrendingUp);
export const TriangleAlertIcon = createIcon(TriangleAlert);
export const TrophyIcon = createIcon(Trophy);
export const Undo2Icon = createIcon(Undo2);
export const UploadIcon = createIcon(Upload);
export const UserIcon = createIcon(User);
export const UserPlusIcon = createIcon(UserPlus);
export const UsersIcon = createIcon(Users);
export const WalletIcon = createIcon(Wallet);
export const ZapFilledIcon = createIcon(Zap, true);
export const ZapIcon = createIcon(Zap);
