import type { CreateComponentTypeRequest } from "../../../lib/types/componentTypes";
import ComponentTypeForm from "./ComponentTypeForm";
import "../component-types.css";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (payload: CreateComponentTypeRequest) => Promise<void> | void;
};

export default function ComponentTypeCreateModal({ open, onClose, onCreated }: Props) {
  if (!open) return null;

  function onBackdrop(e: React.MouseEvent<HTMLDivElement>) {
    // click outside closes
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div className="ct-modal-backdrop" onMouseDown={onBackdrop}>
      <div className="ct-modal ct-modal-xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ct-modal-header">
          <div className="ct-modal-title">Créer un type de composant</div>

          <div className="ct-modal-actions">
            <button type="button" className="ct-btn ct-btn-ghost" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="ct-modal-body">
          <ComponentTypeForm
            onSubmit={async (p) => {
              await onCreated(p);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
