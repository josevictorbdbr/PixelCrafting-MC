import { create } from "zustand";
import type { TextureSummary } from "../types/texture";

const ZOOM_STEPS = [25, 50, 100, 200, 300, 400, 600, 800, 1200, 1600, 2400, 3200, 4800, 6400];

interface EditorState {
  activeTexture: TextureSummary | null;
  activeTool: string;
  /** #rrggbb */
  activeColor: string;
  /** 0-255 */
  activeAlpha: number;
  /** Porcentagem: 100 = um pixel da textura por pixel da tela. */
  zoom: number;
  showGrid: boolean;

  /** Abre uma textura com o lapis selecionado. */
  openTexture: (texture: TextureSummary) => void;
  /** Troca a textura sem mexer na ferramenta (Salvar como). */
  setActiveTexture: (texture: TextureSummary) => void;
  clearActiveTexture: () => void;
  setActiveTool: (toolId: string) => void;
  setColor: (hex: string, alpha: number) => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  toggleGrid: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  activeTexture: null,
  activeTool: "pencil",
  activeColor: "#ffffff",
  activeAlpha: 255,
  zoom: 3200,
  showGrid: false,

  openTexture: (texture) => set({ activeTexture: texture, activeTool: "pencil" }),
  setActiveTexture: (texture) => set({ activeTexture: texture }),
  clearActiveTexture: () => set({ activeTexture: null }),
  setActiveTool: (toolId) => set({ activeTool: toolId }),
  setColor: (hex, alpha) => set({ activeColor: hex, activeAlpha: alpha }),
  setZoom: (zoom) => set({ zoom: Math.min(ZOOM_STEPS[ZOOM_STEPS.length - 1], Math.max(ZOOM_STEPS[0], zoom)) }),
  zoomIn: () => set((s) => ({ zoom: ZOOM_STEPS.find((step) => step > s.zoom) ?? s.zoom })),
  zoomOut: () => set((s) => ({ zoom: ZOOM_STEPS.findLast((step) => step < s.zoom) ?? s.zoom })),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
}));
