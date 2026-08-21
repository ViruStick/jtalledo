"use client";

import { useMemo, useState } from "react";
import { PanelLeft } from "lucide-react";
import { MdOutlineKeyboardArrowLeft } from "react-icons/md";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import DisposicionForm from "@/components/DisposicionForm";
import { GradientCard } from "@/components/gradient-card";
import Directorio from "@/components/Directorio";
import { DESPACHO_OPTIONS, getDespachoId } from "@/lib/despachos";
import { getTemplateSubMenu } from "@/lib/template-navigation";

interface HomeClientProps {
  user: {
    id: string;
    name: string;
    username: string;
    role: string;
    despachoFiscal?: string;
  };
}

export default function HomeClient({ user }: HomeClientProps) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [subMenu, setSubMenu] = useState<string | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);
  const assignedDespachoId = getDespachoId(user.despachoFiscal);
  const [adminDespachoId, setAdminDespachoId] = useState(
    assignedDespachoId || DESPACHO_OPTIONS[0].id,
  );

  const activeDespachoId =
    user.role === "admin" ? adminDespachoId : assignedDespachoId;
  const adminDespachoLabel = DESPACHO_OPTIONS.find(
    (despacho) => despacho.id === adminDespachoId,
  )?.label;
  const currentSubMenu = useMemo(
    () =>
      activeMenu && subMenu
        ? getTemplateSubMenu(activeMenu, subMenu)
        : undefined,
    [activeMenu, subMenu],
  );
  const selectedButton = currentSubMenu?.buttons.find(
    (button) => button.id === selectedDoc,
  );

  const resetNavigation = () => {
    setActiveMenu(null);
    setSubMenu(null);
    setSelectedDoc(null);
  };

  return (
    <SidebarProvider>
      <AppSidebar
        user={user}
        activeMenu={activeMenu}
        setActiveMenu={setActiveMenu}
        subMenu={subMenu}
        setSubMenu={setSubMenu}
        selectedDoc={selectedDoc}
        setSelectedDoc={setSelectedDoc}
      />
      <SidebarInset className="min-w-0 overflow-x-hidden">
        <SiteHeader
          activeMenu={activeMenu}
          subMenu={subMenu}
          selectedDoc={selectedButton?.label || null}
          onHomeClick={resetNavigation}
          onMenuClick={() => {
            setSubMenu(null);
            setSelectedDoc(null);
          }}
          onSubMenuClick={() => setSelectedDoc(null)}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-4">
          {user.role === "admin" && (
            <div className="grid min-w-0 bg-zinc-100 dark:bg-zinc-900 gap-2 overflow-hidden rounded-xl border p-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
              <span className="shrink-0 text-sm font-medium">
                Despacho visualizado
              </span>
              <Select
                value={adminDespachoId}
                onValueChange={(value) => {
                  if (!value) return;
                  setAdminDespachoId(value);
                  setSelectedDoc(null);
                }}
              >
                <SelectTrigger className="w-fit min-w-0 max-w-full bg-white dark:bg-zinc-950 overflow-hidden">
                  <SelectValue
                    className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap"
                    title={adminDespachoLabel}
                  >
                    {adminDespachoLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {DESPACHO_OPTIONS.map((despacho) => (
                    <SelectItem key={despacho.id} value={despacho.id}>
                      {despacho.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {activeMenu === "directorio" ? (
            <Directorio canManage={user.role === "admin"} />
          ) : activeMenu && subMenu && !activeDespachoId ? (
            <div className="flex h-full items-center justify-center text-lg text-muted-foreground">
              Tu usuario no tiene un despacho fiscal asignado
            </div>
          ) : activeMenu && subMenu && selectedButton ? (
            <div className="h-full flex flex-col">
              <button
                onClick={() => setSelectedDoc(null)}
                className="self-start flex items-center gap-1 text-sm mb-4 cursor-pointer"
              >
                <MdOutlineKeyboardArrowLeft />
                <p>Atrás</p>
              </button>
              <DisposicionForm
                menuId={activeMenu}
                submenuId={subMenu}
                buttonId={selectedButton.id}
                despachoId={
                  user.role === "admin" ? activeDespachoId : undefined
                }
                title={selectedButton.label}
                userName={user.name}
                onBack={resetNavigation}
              />
            </div>
          ) : activeMenu && subMenu && currentSubMenu?.buttons.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {currentSubMenu.buttons.map((button) => (
                <GradientCard
                  key={button.id}
                  onClick={() => setSelectedDoc(button.id)}
                >
                  {button.label}
                </GradientCard>
              ))}
            </div>
          ) : activeMenu && subMenu ? (
            <div className="flex h-full items-center justify-center text-lg text-muted-foreground">
              No hay opciones configuradas para este submenú
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground h-full">
              <PanelLeft className="size-10" strokeWidth={1.5} />
              <p className="text-lg">Selecciona una opción del menú</p>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
