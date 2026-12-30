import { useLocalStorage } from "@/hooks/use-local-storage";
import {
  IMPORT_QUEUE_KEY,
  type ImportedGame,
  MAX_IMPORTED_GAMES,
  mergeImportQueue,
} from "@/lib/import/game-import";

export function useImportQueue() {
  const [items, setItems] = useLocalStorage<ImportedGame[]>(
    IMPORT_QUEUE_KEY,
    [],
  );

  const add = (games: ImportedGame[]) => {
    setItems((current) => mergeImportQueue(current, games));
  };

  const update = (id: string, patch: Partial<ImportedGame>) => {
    setItems((current) =>
      current
        .map((item) => (item.id === id ? { ...item, ...patch } : item))
        .slice(0, MAX_IMPORTED_GAMES),
    );
  };

  const remove = (id: string) =>
    setItems((current) => current.filter((item) => item.id !== id));
  const clear = () => setItems([]);

  return { items, add, update, remove, clear };
}
