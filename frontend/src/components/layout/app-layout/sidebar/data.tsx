
import {
  LayoutGridIcon,
  PlusIcon,
  ListIcon,
  PieChartIcon,
  UserCircleIcon,
} from "@/icons";

import type { NavItem } from "./types";

export const navItems: NavItem[] = [
  {
    icon: <LayoutGridIcon className="size-6" />,
    key: "dashboard",
    path: "/dashboard",
  },
  {
    icon: <PlusIcon className="size-6" />,
    key: "addReading",
    path: "/readings/add",
  },
  {
    icon: <ListIcon className="size-6" />,
    key: "readingHistory",
    path: "/readings",
  },
  {
    icon: <PieChartIcon className="size-6" />,
    key: "reports",
    path: "/reports",
  },
  {
    icon: <UserCircleIcon className="size-6" />,
    key: "userProfile",
    path: "/profile",
  },
];

export const othersItems: NavItem[] = [];

export const supportItems: NavItem[] = [];
