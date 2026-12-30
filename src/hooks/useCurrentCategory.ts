import { useRef, useState, type RefObject } from "react";
import { CATEGORIES, type CategoryId } from "../types/texture";

type SectionRefs = RefObject<Partial<Record<CategoryId, HTMLElement | null>>>;

const TOP_MARGIN_PX = 24;

/** Categoria destacada na lateral: a clicada, ou a que esta no topo da lista ao rolar. */
export function useCurrentCategory(sectionRefs: SectionRefs) {
  const [current, setCurrent] = useState<CategoryId>(CATEGORIES[0].id);
  // A rolagem causada pelo clique nao deve trocar a categoria clicada.
  const followsScrollRef = useRef(true);

  const select = (category: CategoryId) => {
    followsScrollRef.current = false;
    setCurrent(category);
  };

  const followScroll = () => {
    followsScrollRef.current = true;
  };

  const handleScroll = (list: HTMLElement) => {
    if (!followsScrollRef.current) return;
    const limit = list.getBoundingClientRect().top + TOP_MARGIN_PX;
    const passed = CATEGORIES.filter(({ id }) => {
      const section = sectionRefs.current[id];
      return section && section.getBoundingClientRect().top <= limit;
    });
    const last = passed.at(-1);
    if (last) setCurrent(last.id);
  };

  return { current, select, followScroll, handleScroll };
}
