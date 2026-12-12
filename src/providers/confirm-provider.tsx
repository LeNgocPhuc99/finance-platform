import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  ConfirmDialog,
  type ConfirmDialogProps,
} from "@/components/confirm-dialog";

export type ConfirmOptions = Pick<
  ConfirmDialogProps,
  "title" | "message" | "confirmLabel" | "cancelLabel" | "destructive"
> & {
  /**
   * Runs when the user confirms. The dialog shows a spinner and cannot be
   * closed until it settles; if it throws, `confirm` rejects with the error.
   */
  action?: () => Promise<unknown>;
};

/** Resolves `true` when confirmed, `false` when cancelled or dismissed. */
type Confirm = (options: ConfirmOptions) => Promise<boolean>;

type Pending = {
  resolve: (confirmed: boolean) => void;
  reject: (error: unknown) => void;
};

const ConfirmContext = createContext<Confirm | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  // Kept after closing so the text does not change during the fade-out.
  const [options, setOptions] = useState<ConfirmOptions>({ title: "" });
  const pendingRef = useRef<Pending | null>(null);

  const confirm = useCallback<Confirm>((next) => {
    // A new request replaces one that is still open.
    pendingRef.current?.resolve(false);
    setOptions(next);
    setLoading(false);
    setVisible(true);
    return new Promise<boolean>((resolve, reject) => {
      pendingRef.current = { resolve, reject };
    });
  }, []);

  const close = () => {
    setVisible(false);
    pendingRef.current = null;
  };

  const handleCancel = () => {
    pendingRef.current?.resolve(false);
    close();
  };

  const handleConfirm = async () => {
    const pending = pendingRef.current;
    if (!pending) return;
    const { action } = options;
    if (!action) {
      pending.resolve(true);
      close();
      return;
    }

    setLoading(true);
    try {
      await action();
      pending.resolve(true);
    } catch (error) {
      pending.reject(error);
    }
    close();
  };

  const { action: _action, ...dialogProps } = options;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        {...dialogProps}
        visible={visible}
        loading={loading}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </ConfirmContext.Provider>
  );
}

/** `const confirm = useConfirm(); if (await confirm({ title: "…" })) …` */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm)
    throw new Error("useConfirm must be used inside ConfirmProvider");
  return confirm;
}
