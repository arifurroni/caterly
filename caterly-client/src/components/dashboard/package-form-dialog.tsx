"use client";

/**
 * Create/edit package dialog (incl. menu items) - SHARED by the manager
 * dashboard and the admin packages view (both talk to the same
 * POST/PUT /api/packages endpoints; the backend allows owner or admin).
 *
 * Mount-only pattern: the parent renders it only while a dialog is
 * open - `{dialog && <PackageFormDialog key={...} ... />}` - so the
 * form always initialises from the current target without any
 * setState-in-effect. Categories come from GET /api/categories (so
 * admin-created categories appear immediately), falling back to the
 * built-in label map if that request fails.
 */
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  createManagerPackage,
  updateManagerPackage,
  type PackageInput,
} from "@/lib/manager-api";
import {
  CATEGORY_LABELS,
  defaultCategoryOptions,
  fetchCategories,
  type CateringPackage,
  type Category,
  type MenuItem,
} from "@/lib/packages-api";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const EMPTY_ITEM: MenuItem = { name: "", description: "", category: "" };
const DEFAULT_IMAGE = "/images/package-wedding.jpg";

interface FormState {
  name: string;
  description: string;
  /** Category slug - validated server-side against the category list. */
  category: string;
  image: string;
  pricePerPerson: string;
  minimumGuests: string;
  additionalInformation: string;
  isPublished: boolean;
  menuItems: MenuItem[];
}

function newForm(): FormState {
  return {
    name: "",
    description: "",
    category: "wedding",
    image: DEFAULT_IMAGE,
    pricePerPerson: "",
    minimumGuests: "10",
    additionalInformation: "",
    isPublished: true,
    menuItems: [{ ...EMPTY_ITEM }],
  };
}

function formFrom(pkg: CateringPackage): FormState {
  return {
    name: pkg.name,
    description: pkg.description,
    category: pkg.category,
    image: pkg.image || DEFAULT_IMAGE,
    pricePerPerson: String(pkg.pricePerPerson),
    minimumGuests: String(pkg.minimumGuests ?? pkg.minGuests),
    additionalInformation: pkg.additionalInformation ?? "",
    isPublished: pkg.isPublished !== false,
    menuItems:
      pkg.menuItems && pkg.menuItems.length > 0
        ? pkg.menuItems.map((item) => ({ ...item }))
        : [{ ...EMPTY_ITEM }],
  };
}

/** Client-side mirror of the backend rules (the server still validates). */
function validate(form: FormState): string[] {
  const errors: string[] = [];
  const name = form.name.trim();
  const description = form.description.trim();

  if (name.length < 2 || name.length > 100) {
    errors.push("Package name must be between 2 and 100 characters.");
  }
  if (description.length < 10 || description.length > 2000) {
    errors.push("Description must be between 10 and 2000 characters.");
  }
  if (!form.image.trim()) {
    errors.push("Image path is required.");
  }
  const price = Number(form.pricePerPerson);
  if (!Number.isFinite(price) || price < 0) {
    errors.push("Price per person must be 0 or more.");
  }
  const guests = Number(form.minimumGuests);
  if (!Number.isFinite(guests) || guests < 1) {
    errors.push("Minimum guests must be at least 1.");
  }
  if (form.menuItems.length === 0) {
    errors.push("Add at least one menu item.");
  }
  form.menuItems.forEach((item, i) => {
    if (item.name.trim().length < 2 || item.name.trim().length > 100) {
      errors.push(`Menu item ${i + 1}: name must be 2-100 characters.`);
    }
    if (item.description.trim().length < 5 || item.description.trim().length > 1000) {
      errors.push(`Menu item ${i + 1}: description must be 5-1000 characters.`);
    }
    if (item.category.trim().length < 2 || item.category.trim().length > 50) {
      errors.push(`Menu item ${i + 1}: category must be 2-50 characters.`);
    }
  });

  return errors;
}

export default function PackageFormDialog({
  mode,
  pkg,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  /** The package being edited (null in create mode). */
  pkg: CateringPackage | null;
  onClose: () => void;
  /** Called after a successful save so the parent can reload its list. */
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>(() =>
    mode === "edit" && pkg ? formFrom(pkg) : newForm()
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState<Category[]>(defaultCategoryOptions);

  // Load the live category list once (mount-only, no setState in the
  // effect body itself - only from the async callback).
  useEffect(() => {
    let cancelled = false;
    fetchCategories().then((list) => {
      if (!cancelled && list.length > 0) setCategories(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const closeDialog = (open: boolean) => {
    if (!open || busy) onClose();
  };

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const setItemField = (index: number, patch: Partial<MenuItem>) =>
    setForm((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((item, i) =>
        i === index ? { ...item, ...patch } : item
      ),
    }));

  const addItem = () =>
    setForm((prev) => ({ ...prev, menuItems: [...prev.menuItems, { ...EMPTY_ITEM }] }));

  const removeItem = (index: number) =>
    setForm((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((_, i) => i !== index),
    }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    const problems = validate(form);
    if (problems.length > 0) {
      setErrors(problems);
      return;
    }
    setErrors([]);
    setBusy(true);

    const payload: PackageInput = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category as PackageInput["category"],
      image: form.image.trim(),
      pricePerPerson: Number(form.pricePerPerson),
      minimumGuests: Number(form.minimumGuests),
      menuItems: form.menuItems.map((item) => ({
        name: item.name.trim(),
        description: item.description.trim(),
        category: item.category.trim(),
        image: (item.image ?? "").trim(),
      })),
      additionalInformation: form.additionalInformation.trim(),
      isPublished: form.isPublished,
    };

    try {
      if (mode === "create") {
        await createManagerPackage(payload);
        toast.add({
          type: "success",
          title: "Package created",
          description: `${payload.name} has been added to the catalogue.`,
        });
      } else if (pkg) {
        await updateManagerPackage(pkg._id, payload);
        toast.add({
          type: "success",
          title: "Package updated",
          description: `${payload.name} has been saved.`,
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.add({
        type: "error",
        title: mode === "create" ? "Couldn't create package" : "Couldn't save package",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  // Keep the select valid when the package's category isn't in the
  // loaded list (e.g. the categories request fell back to defaults).
  const options =
    categories.some((c) => c.slug === form.category)
      ? categories
      : [
          ...categories,
          {
            id: form.category,
            name: CATEGORY_LABELS[form.category as keyof typeof CATEGORY_LABELS] ?? form.category,
            slug: form.category,
            description: "",
            packageCount: 0,
          },
        ];

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New package" : "Edit package"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Add a catering package to the catalogue. You can manage its menu items here."
              : "Update the package details and its menu items. Changes are visible on the website once published."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
            {errors.length > 0 ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
              >
                <p className="font-medium">Please fix the following:</p>
                <ul className="mt-1 list-inside list-disc space-y-0.5">
                  {errors.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="pkg-name">Package name</Label>
                <Input
                  id="pkg-name"
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                  placeholder="e.g. Royal Wedding Feast"
                  maxLength={100}
                  required
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="pkg-description">Description</Label>
                <Textarea
                  id="pkg-description"
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="What does this package offer?"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pkg-category">Category</Label>
                <NativeSelect
                  id="pkg-category"
                  className="w-full"
                  value={form.category}
                  onChange={(e) => setField("category", e.target.value)}
                >
                  {options.map((category) => (
                    <NativeSelectOption key={category.slug} value={category.slug}>
                      {category.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pkg-image">Image path</Label>
                <Input
                  id="pkg-image"
                  value={form.image}
                  onChange={(e) => setField("image", e.target.value)}
                  placeholder="/images/package-wedding.jpg"
                  maxLength={300}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pkg-price">Price per person (৳)</Label>
                <Input
                  id="pkg-price"
                  type="number"
                  min={0}
                  step="1"
                  value={form.pricePerPerson}
                  onChange={(e) => setField("pricePerPerson", e.target.value)}
                  placeholder="60"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pkg-guests">Minimum guests</Label>
                <Input
                  id="pkg-guests"
                  type="number"
                  min={1}
                  step="1"
                  value={form.minimumGuests}
                  onChange={(e) => setField("minimumGuests", e.target.value)}
                  placeholder="10"
                  required
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="pkg-info">Additional information (optional)</Label>
                <Textarea
                  id="pkg-info"
                  value={form.additionalInformation}
                  onChange={(e) => setField("additionalInformation", e.target.value)}
                  rows={2}
                  maxLength={2000}
                  placeholder="Serving time, dietary notes, setup details…"
                />
              </div>

              <div className="flex items-center gap-3 sm:col-span-2">
                <Switch
                  id="pkg-published"
                  checked={form.isPublished}
                  onCheckedChange={(checked) => setField("isPublished", Boolean(checked))}
                />
                <Label htmlFor="pkg-published" className="mb-0 cursor-pointer">
                  Published
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {form.isPublished ? "Visible on the website" : "Hidden draft"}
                  </span>
                </Label>
              </div>
            </div>

            {/* --- menu items --- */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-heading">Menu items</p>
                  <p className="text-xs text-muted-foreground">
                    Dishes included in this package (at least one).
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addItem}>
                  <Plus className="mr-1.5 size-3.5" aria-hidden />
                  Add item
                </Button>
              </div>

              {form.menuItems.map((item, index) => (
                <div
                  key={index}
                  className="space-y-2 rounded-xl border border-border bg-muted/30 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Item {index + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={form.menuItems.length === 1}
                      onClick={() => removeItem(index)}
                      aria-label={`Remove menu item ${index + 1}`}
                    >
                      <Trash2 className="mr-1 size-3.5" aria-hidden />
                      Remove
                    </Button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input
                      value={item.name}
                      onChange={(e) => setItemField(index, { name: e.target.value })}
                      placeholder="Dish name (e.g. Spring Rolls)"
                      maxLength={100}
                      aria-label={`Menu item ${index + 1} name`}
                      required
                    />
                    <Input
                      value={item.category}
                      onChange={(e) => setItemField(index, { category: e.target.value })}
                      placeholder="Course (e.g. Starter)"
                      maxLength={50}
                      aria-label={`Menu item ${index + 1} category`}
                      required
                    />
                  </div>
                  <Textarea
                    value={item.description}
                    onChange={(e) => setItemField(index, { description: e.target.value })}
                    rows={2}
                    maxLength={1000}
                    placeholder="Short description of the dish"
                    aria-label={`Menu item ${index + 1} description`}
                    required
                  />
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onClose()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy
                ? "Saving…"
                : mode === "create"
                  ? "Create package"
                  : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
