import { BarChart3, FileText, Home, Plus, Settings, Users, ClipboardCheck } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();

  // Define menu items based on user roles
  const getMenuItems = () => {
    const baseItems = [
      { title: "Dashboard", url: "/dashboard", icon: Home, roles: ["admin", "hr_manager", "executive", "employee"] },
    ];

    // Role-specific menu items
    if (user?.role === "admin") {
      return [
        ...baseItems,
        { title: "My Surveys", url: "/my-surveys", icon: FileText, roles: ["admin"] },
        { title: "Create Survey", url: "/create-survey", icon: Plus, roles: ["admin"] },
        { title: "Analytics", url: "/analytics", icon: BarChart3, roles: ["admin"] },
        { title: "User Management", url: "/users", icon: Users, roles: ["admin"] },
        { title: "Settings", url: "/settings", icon: Settings, roles: ["admin"] },
      ];
    }

    if (user?.role === "hr_manager") {
      return [
        ...baseItems,
        { title: "My Surveys", url: "/my-surveys", icon: FileText, roles: ["hr_manager"] },
        { title: "Create Survey", url: "/create-survey", icon: Plus, roles: ["hr_manager"] },
        { title: "Analytics", url: "/analytics", icon: BarChart3, roles: ["hr_manager"] },
        { title: "Take Survey", url: "/take-survey", icon: ClipboardCheck, roles: ["hr_manager"] },
      ];
    }

    if (user?.role === "executive") {
      return [
        ...baseItems,
        { title: "Available Surveys", url: "/my-surveys", icon: FileText, roles: ["executive"] },
        { title: "Take Survey", url: "/take-survey", icon: ClipboardCheck, roles: ["executive"] },
        { title: "Team Analytics", url: "/analytics", icon: BarChart3, roles: ["executive"] },
      ];
    }

    // Default for employees
    return [
      ...baseItems,
      { title: "Available Surveys", url: "/my-surveys", icon: FileText, roles: ["employee"] },
      { title: "Take Survey", url: "/take-survey", icon: ClipboardCheck, roles: ["employee"] },
    ];
  };

  const menuItems = getMenuItems();

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-accent hover:text-accent-foreground"
                        }`
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Role indicator at bottom */}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <div className="px-3 py-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <Users className="h-3 w-3" />
                <span className="capitalize">
                  {user?.role?.replace('_', ' ')} Access
                </span>
              </div>
              <div className="text-[10px] text-muted-foreground/70 mt-1">
                {user?.department}
              </div>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}