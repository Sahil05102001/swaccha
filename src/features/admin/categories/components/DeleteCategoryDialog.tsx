import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";

import { useSnackbar } from "@/contexts/SnackbarContext";
import { useProducts } from "@/features/admin/products/hooks/useProducts";

import { useDeleteCategory } from "../hooks/useDeleteCategory";

import type { Category } from "../types/category";

interface DeleteCategoryDialogProps {
  open: boolean;
  category: Category | null;
  onClose: () => void;
}

export default function DeleteCategoryDialog({
  open,
  category,
  onClose,
}: DeleteCategoryDialogProps) {
  const { showSnackbar } = useSnackbar();
  const deleteCategory = useDeleteCategory();
  const { data: products = [], isLoading } = useProducts();

  const name = category?.name.trim().toLowerCase() ?? "";
  const productCount = name
    ? products.filter(
        (product) => (product.category ?? "").trim().toLowerCase() === name,
      ).length
    : 0;

  const handleDelete = async () => {
    if (!category || productCount > 0) return;

    try {
      await deleteCategory.mutateAsync(category.id);
      showSnackbar("Category deleted.", "success");
      onClose();
    } catch (err) {
      showSnackbar(
        err instanceof Error ? err.message : "Could not delete the category.",
        "error",
      );
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Delete category</DialogTitle>

      <DialogContent>
        {productCount > 0 ? (
          <Alert severity="warning">
            <strong>{category?.name}</strong> is used by {productCount}{" "}
            {productCount === 1 ? "product" : "products"}. Move{" "}
            {productCount === 1 ? "it" : "them"} to another category first,
            then delete this one. You can also switch the category to
            inactive instead.
          </Alert>
        ) : (
          <Typography>
            Are you sure you want to delete <strong>{category?.name}</strong>?
            No products use it.
          </Typography>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={deleteCategory.isPending}>
          Cancel
        </Button>

        <Button
          color="error"
          variant="contained"
          onClick={handleDelete}
          disabled={deleteCategory.isPending || isLoading || productCount > 0}
        >
          {deleteCategory.isPending ? "Deleting..." : "Delete"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}