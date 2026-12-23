"use client";

import * as React from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { NavUser } from "@/components/nav-user";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  MdOutlineDescription,
  MdOutlinePendingActions,
  MdOutlineNoteAdd,
  MdOutlineContactMail,
} from "react-icons/md";
import { HiOutlineDocumentText } from "react-icons/hi2";
import { BsClipboard2Check } from "react-icons/bs";
import { FaUserGroup } from "react-icons/fa6";
import { Monitor, Shield } from "lucide-react";
import { TEMPLATE_MENUS } from "@/lib/template-navigation";

const menuIcons: Record<string, React.ElementType> = {
  disposiciones: HiOutlineDocumentText,
  requerimientos: MdOutlinePendingActions,
  providencias: MdOutlineNoteAdd,
  actas: BsClipboard2Check,
  declaraciones: MdOutlineDescription,
  oficios: MdOutlineContactMail,
  ufec: Shield,
};

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  activeMenu: string | null;
  setActiveMenu: (menu: string | null) => void;
  subMenu: string | null;
  setSubMenu: (menu: string | null) => void;
  selectedDoc: string | null;
  setSelectedDoc: (doc: string | null) => void;
  user: {
    name: string;
    username: string;
    role: string;
  };
}

export function AppSidebar({
  activeMenu,
  setActiveMenu,
  subMenu,
  setSubMenu,
  selectedDoc,
  setSelectedDoc,
  user,
  ...props
}: AppSidebarProps) {
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="JTF">
              <div className="flex aspect-square size-8 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground">
                <Monitor className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-bold">JTF</span>
                <span className="truncate text-xs">Sistema de Plantillas</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarSeparator />
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navegación</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {TEMPLATE_MENUS.map((menu) => {
                const Icon = menuIcons[menu.id];

                if (menu.submenus.length === 0) {
                  return (
                    <SidebarMenuItem key={menu.id}>
                      <SidebarMenuButton
                        className="cursor-pointer"
                        isActive={activeMenu === menu.id}
                        onClick={() => {
                          setActiveMenu(menu.id);
                          setSubMenu(null);
                          setSelectedDoc(null);
                          if (isMobile) setOpenMobile(false);
                        }}
                        tooltip={menu.label}
                      >
                        <Icon />
                        <span>{menu.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                }

                return (
                  <Collapsible
                    key={menu.id}
                    open={activeMenu === menu.id}
                    onOpenChange={(open) => {
                      if (open) {
                        setActiveMenu(menu.id);
                        setSubMenu(null);
                        setSelectedDoc(null);
                      }
                    }}
                  >
                    <SidebarMenuItem>
                      <CollapsibleTrigger render={<div />} nativeButton={false}>
                        <SidebarMenuButton
                          className="cursor-pointer"
                          isActive={activeMenu === menu.id}
                          tooltip={menu.label}
                        >
                          <Icon />
                          <span>{menu.label}</span>
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {menu.submenus.map((submenu) => (
                            <SidebarMenuSubItem key={submenu.id}>
                              <SidebarMenuSubButton
                                className="cursor-pointer"
                                isActive={subMenu === submenu.id}
                                onClick={() => {
                                  setSubMenu(submenu.id);
                                  setSelectedDoc(null);
                                  if (isMobile) setOpenMobile(false);
                                }}
                              >
                                <span>{submenu.label}</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                );
              })}

              <SidebarMenuItem>
                <SidebarMenuButton
                  className="cursor-pointer"
                  isActive={activeMenu === "directorio"}
                  onClick={() => {
                    setActiveMenu("directorio");
                    setSubMenu(null);
                    setSelectedDoc(null);
                    if (isMobile) setOpenMobile(false);
                  }}
                  tooltip="Directorio"
                >
                  <FaUserGroup />
                  <span>Directorio</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <NavUser user={user} />
    </Sidebar>
  );
}
