"use client";

import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  getTemplateMenu,
  getTemplateSubMenu,
} from "@/lib/template-navigation";

interface SiteHeaderProps {
  activeMenu: string | null;
  subMenu: string | null;
  selectedDoc: string | null;
  onHomeClick: () => void;
  onMenuClick: () => void;
  onSubMenuClick: () => void;
}

export function SiteHeader({
  activeMenu,
  subMenu,
  selectedDoc,
  onHomeClick,
  onMenuClick,
  onSubMenuClick,
}: SiteHeaderProps) {
  const menuLabel =
    activeMenu === "directorio"
      ? "Directorio"
      : activeMenu
        ? getTemplateMenu(activeMenu)?.label || activeMenu
        : "";
  const subMenuLabel =
    activeMenu && subMenu
      ? getTemplateSubMenu(activeMenu, subMenu)?.label || subMenu
      : "";

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="cursor-pointer -ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem className="hidden md:block">
            <BreadcrumbLink
              render={<button type="button" />}
              onClick={onHomeClick}
              className="cursor-pointer"
            >
              Inicio
            </BreadcrumbLink>
          </BreadcrumbItem>
          {activeMenu && (
            <>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink
                  render={<button type="button" />}
                  onClick={onMenuClick}
                  className="cursor-pointer"
                >
                  {menuLabel}
                </BreadcrumbLink>
              </BreadcrumbItem>
            </>
          )}
          {subMenu && (
            <>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink
                  render={<button type="button" />}
                  onClick={onSubMenuClick}
                  className="cursor-pointer"
                >
                  {subMenuLabel}
                </BreadcrumbLink>
              </BreadcrumbItem>
            </>
          )}
          {selectedDoc && (
            <>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>{selectedDoc}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
          {!activeMenu && (
            <>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>Panel principal</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  );
}
