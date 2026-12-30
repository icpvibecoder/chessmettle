/**
 * Chess UI barrel. Future analysis, puzzle, and opening surfaces import board
 * primitives and panels from `@/components/chess` so the visual language stays
 * consistent across the whole product.
 */

export { ChessBoard } from "@/components/chess/ChessBoard";
export { ChessPiece } from "@/components/chess/ChessPiece";
export { BoardCoordinates } from "@/components/chess/BoardCoordinates";
export { PromotionDialog } from "@/components/chess/PromotionDialog";
export { PlayerCard } from "@/components/chess/PlayerCard";
export { ClockDisplay } from "@/components/chess/ClockDisplay";
export { MoveList } from "@/components/chess/MoveList";
export { CapturedMaterial } from "@/components/chess/CapturedMaterial";
export { GameStatusBar } from "@/components/chess/GameStatusBar";
export { EvaluationBar } from "@/components/chess/EvaluationBar";
export { GameOverPanel } from "@/components/chess/GameOverPanel";
export { GameControls } from "@/components/chess/GameControls";
export { DifficultySelector } from "@/components/chess/DifficultySelector";
export {
  ColorSelector,
  resolveColorChoice,
} from "@/components/chess/ColorSelector";
