"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Globe2,
  Mail,
  MapPin,
  Plus,
  Search,
  Phone,
  Pencil,
  Trash2,
  NotebookPen,
} from "lucide-react";
import { LuLoaderCircle } from "react-icons/lu";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DirectorioRegistro, TipoProveedor } from "@/lib/directorio";

const FORM_INICIAL = {
  empresa: "",
  proveedor: "" as TipoProveedor | "",
  direccionFisica: "",
  web: "",
  correoElectronico: "",
  numero: "",
  otros: "",
};

interface DirectorioProps {
  canManage: boolean;
}

export default function Directorio({ canManage }: DirectorioProps) {
  const [registros, setRegistros] = useState<DirectorioRegistro[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState<DirectorioRegistro | null>(null);
  const [eliminando, setEliminando] = useState<DirectorioRegistro | null>(null);
  const [procesandoEliminacion, setProcesandoEliminacion] = useState(false);
  const [form, setForm] = useState({ ...FORM_INICIAL });

  useEffect(() => {
    void cargarRegistros();
  }, []);

  useEffect(() => {
    if (!abierto && !eliminando) return;

    const overflowAnterior = document.body.style.overflow;
    const cerrarConEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setAbierto(false);
        setEliminando(null);
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", cerrarConEscape);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", cerrarConEscape);
    };
  }, [abierto, eliminando]);

  async function cargarRegistros() {
    setCargando(true);
    setError(null);
    try {
      const response = await fetch("/api/directorio");
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "No se pudo cargar el Directorio");
      setRegistros(data.registros ?? []);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo cargar el Directorio",
      );
    } finally {
      setCargando(false);
    }
  }

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase("es");
    if (!termino) return registros;

    return registros.filter((registro) =>
      [
        registro.empresa,
        registro.proveedor,
        registro.direccionFisica,
        registro.web,
        registro.correoElectronico,
        registro.numero,
        registro.otros,
      ].some((valor) => valor.toLocaleLowerCase("es").includes(termino)),
    );
  }, [busqueda, registros]);

  function abrirFormularioCrear() {
    setEditando(null);
    setForm({ ...FORM_INICIAL });
    setAbierto(true);
  }

  function abrirFormularioEditar(registro: DirectorioRegistro) {
    setEditando(registro);
    setForm({
      empresa: registro.empresa,
      proveedor: registro.proveedor,
      direccionFisica: registro.direccionFisica,
      web: registro.web,
      correoElectronico: registro.correoElectronico,
      numero: registro.numero,
      otros: registro.otros,
    });
    setAbierto(true);
  }

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.proveedor) {
      toast.error("Selecciona el tipo de proveedor");
      return;
    }

    setGuardando(true);
    try {
      const response = await fetch("/api/directorio", {
        method: editando ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editando ? { ...form, id: editando.id } : form),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "No se pudo guardar el registro");

      setRegistros((actuales) =>
        editando
          ? actuales.map((registro) =>
              registro.id === editando.id ? data.registro : registro,
            )
          : [data.registro, ...actuales],
      );
      setForm({ ...FORM_INICIAL });
      setAbierto(false);
      setEditando(null);
      setError(null);
      toast.success(
        editando
          ? "Empresa actualizada correctamente"
          : "Empresa agregada al Directorio",
      );
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "No se pudo guardar el registro",
      );
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarEliminacion() {
    if (!eliminando) return;

    setProcesandoEliminacion(true);
    try {
      const response = await fetch("/api/directorio", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: eliminando.id }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "No se pudo eliminar la empresa");
      }

      setRegistros((actuales) =>
        actuales.filter((registro) => registro.id !== eliminando.id),
      );
      setEliminando(null);
      toast.success("Empresa eliminada del Directorio");
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "No se pudo eliminar la empresa",
      );
    } finally {
      setProcesandoEliminacion(false);
    }
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold sm:text-2xl">
            Directorio de empresas
          </h2>
          <p className="text-sm text-muted-foreground">
            Consulta y registra proveedores nacionales e internacionales.
          </p>
        </div>
        {canManage && (
          <Button
            onClick={abrirFormularioCrear}
            className="w-full cursor-pointer sm:w-auto"
          >
            <Plus />
            Agregar empresa
          </Button>
        )}
      </div>

      <div className="relative w-full sm:max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Buscar empresa, proveedor, correo..."
          className="pl-9"
          aria-label="Buscar en el directorio"
        />
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          <p className="font-medium">Directorio pendiente de conexión</p>
          <p className="mt-1 text-muted-foreground">{error}</p>
        </div>
      )}

      {cargando ? (
        <div className="flex flex-1 items-center justify-center py-16">
          <LuLoaderCircle className="size-8 animate-spin text-muted-foreground" />
        </div>
      ) : filtrados.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed py-16 text-center">
          <Building2
            className="mb-3 size-10 text-muted-foreground"
            strokeWidth={1.5}
          />
          <p className="font-medium">
            {busqueda
              ? "No hay resultados para la búsqueda"
              : "Todavía no hay empresas registradas"}
          </p>
          <p className="mt-1 max-w-sm px-4 text-sm text-muted-foreground">
            {busqueda
              ? "Prueba con otro nombre, tipo, correo o número."
              : "Los registros nuevos aparecerán aquí cuando Neon esté conectado."}
          </p>
        </div>
      ) : (
        <div className="grid min-h-0 grid-cols-1 gap-4 overflow-y-auto pb-2 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtrados.map((registro) => (
            <Card
              key={registro.id}
              className="h-auto bg-gray-100 dark:bg-black border ring-0"
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="wrap-break-word text-lg font-semibold">
                    {registro.empresa}
                  </CardTitle>
                  <span className="shrink-0 rounded-full bg-black/50 text-white dark:bg-white dark:text-black px-2.5 py-1 text-xs font-medium">
                    {registro.proveedor}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <Dato
                    icon={MapPin}
                    texto={registro.direccionFisica}
                    fallback="Sin dirección física"
                  />
                  <Dato
                    icon={Globe2}
                    texto={registro.web}
                    fallback="Sin pagina web"
                    enlace
                  />
                  <Dato
                    icon={Mail}
                    texto={registro.correoElectronico}
                    fallback="Sin correo electrónico"
                    correo
                  />
                  <Dato
                    icon={Phone}
                    texto={registro.numero}
                    fallback="Sin número"
                  />
                </div>
                {registro.otros && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <NotebookPen className="size-4 text-zinc-600 dark:text-zinc-400" />
                      <p className="text-sm font-medium tracking-wide text-muted-foreground">
                        Otros datos
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/80 dark:bg-zinc-900/80 p-3">
                      <p className="h-40 line-clamp-4 overflow-y-auto whitespace-pre-wrap wrap-break-word">
                        {registro.otros}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
              {canManage && (
                <CardFooter className="gap-2 border-t pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => abrirFormularioEditar(registro)}
                    className="flex-1 cursor-pointer"
                  >
                    <Pencil />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setEliminando(registro)}
                    className="flex-1 cursor-pointer"
                  >
                    <Trash2 />
                    Eliminar
                  </Button>
                </CardFooter>
              )}
            </Card>
          ))}
        </div>
      )}

      {abierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 supports-backdrop-filter:backdrop-blur-xs"
            aria-hidden="true"
            onClick={() => !guardando && setAbierto(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="directorio-modal-title"
            aria-describedby="directorio-modal-description"
            className="relative z-10 flex flex-col max-h-[90vh] w-full max-w-xl gap-6 rounded-4xl bg-popover p-6 text-popover-foreground ring-1 ring-foreground/5 outline-none"
          >
            <div className="grid gap-1.5 text-center sm:text-left">
              <h2
                id="directorio-modal-title"
                className="font-heading text-lg font-medium"
              >
                {editando ? "Editar empresa" : "Agregar empresa"}
              </h2>
              <p
                id="directorio-modal-description"
                className="text-sm text-muted-foreground"
              >
                Empresa y proveedor son obligatorios. Los demás datos pueden
                completarse después.
              </p>
            </div>
            <form
              id="directorio-form"
              onSubmit={guardar}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 overflow-y-auto max-h-[60vh]"
            >
              <Campo label="Empresa" requerido>
                <Input
                  value={form.empresa}
                  onChange={(event) =>
                    setForm({ ...form, empresa: event.target.value })
                  }
                  maxLength={200}
                  required
                />
              </Campo>
              <Campo label="Proveedor" requerido>
                <Select
                  value={form.proveedor}
                  onValueChange={(value) =>
                    setForm({
                      ...form,
                      proveedor: (value ?? "") as TipoProveedor | "",
                    })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Nacional">Nacional</SelectItem>
                    <SelectItem value="Internacional">Internacional</SelectItem>
                  </SelectContent>
                </Select>
              </Campo>
              <Campo label="Dirección física" className="sm:col-span-2">
                <Input
                  value={form.direccionFisica}
                  onChange={(event) =>
                    setForm({ ...form, direccionFisica: event.target.value })
                  }
                  maxLength={500}
                />
              </Campo>
              <Campo label="Web">
                <Input
                  type="url"
                  value={form.web}
                  onChange={(event) =>
                    setForm({ ...form, web: event.target.value })
                  }
                  placeholder="https://empresa.com"
                />
              </Campo>
              <Campo label="Correo electrónico">
                <Input
                  type="email"
                  value={form.correoElectronico}
                  onChange={(event) =>
                    setForm({ ...form, correoElectronico: event.target.value })
                  }
                  placeholder="contacto@empresa.com"
                  maxLength={254}
                />
              </Campo>
              <Campo label="Número (9 dígitos)" className="sm:col-span-2">
                <Input
                  value={form.numero}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      numero: event.target.value.replace(/\D/g, "").slice(0, 9),
                    })
                  }
                  inputMode="numeric"
                  pattern="[0-9]{9}"
                  minLength={9}
                  maxLength={9}
                  placeholder="987654321"
                />
              </Campo>
              <Campo label="Otros" className="sm:col-span-2">
                <Textarea
                  value={form.otros}
                  onChange={(event) =>
                    setForm({ ...form, otros: event.target.value })
                  }
                  rows={4}
                  maxLength={2000}
                  className="resize-none"
                />
              </Campo>
            </form>
            <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAbierto(false);
                  setEditando(null);
                }}
                className="cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="directorio-form"
                disabled={guardando}
                className="cursor-pointer"
              >
                {guardando && <LuLoaderCircle className="animate-spin" />}
                {guardando
                  ? "Guardando..."
                  : editando
                    ? "Guardar cambios"
                    : "Guardar empresa"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {eliminando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 supports-backdrop-filter:backdrop-blur-xs"
            aria-hidden="true"
            onClick={() => !procesandoEliminacion && setEliminando(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="eliminar-empresa-title"
            aria-describedby="eliminar-empresa-description"
            className="relative z-10 grid w-full max-w-sm gap-6 rounded-4xl bg-popover p-6 text-popover-foreground ring-1 ring-foreground/5"
          >
            <div className="grid gap-1.5 text-center sm:text-left">
              <h2
                id="eliminar-empresa-title"
                className="font-heading text-lg font-medium"
              >
                Eliminar empresa
              </h2>
              <p
                id="eliminar-empresa-description"
                className="text-sm text-muted-foreground"
              >
                ¿Estás seguro de eliminar a{" "}
                <strong>{eliminando.empresa}</strong>? Esta acción no se puede
                deshacer.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={procesandoEliminacion}
                onClick={() => setEliminando(null)}
                className="cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={procesandoEliminacion}
                onClick={confirmarEliminacion}
                className="cursor-pointer"
              >
                {procesandoEliminacion && (
                  <LuLoaderCircle className="animate-spin" />
                )}
                {procesandoEliminacion ? "Eliminando..." : "Eliminar"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Campo({
  label,
  requerido,
  className = "",
  children,
}: {
  label: string;
  requerido?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      <Label>
        {label}
        {requerido && <span className="ml-1 text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}

function Dato({
  icon: Icon,
  texto,
  fallback,
  enlace,
  correo,
}: {
  icon: typeof MapPin;
  texto: string;
  fallback: string;
  enlace?: boolean;
  correo?: boolean;
}) {
  const contenido = texto || fallback;
  return (
    <div className="flex min-w-0 items-start gap-2">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      {texto && (enlace || correo) ? (
        <a
          href={correo ? `mailto:${texto}` : texto}
          target={enlace ? "_blank" : undefined}
          rel={enlace ? "noreferrer" : undefined}
          className="min-w-0 break-all text-primary hover:underline"
        >
          {contenido}
        </a>
      ) : (
        <span
          className={`min-w-0 wrap-break-word ${texto ? "" : "text-muted-foreground"}`}
        >
          {contenido}
        </span>
      )}
    </div>
  );
}
