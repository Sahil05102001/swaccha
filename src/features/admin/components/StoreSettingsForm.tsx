import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Grid,
  Link as MuiLink,
  MenuItem,
  Stack,
  TextField,
  Typography,
  type TextFieldProps,
} from "@mui/material";
import { Link } from "react-router-dom";
import SectionCard from "@/components/common/SectionCard";
import AdminSelect from "./AdminSelect";
import ImageUploadField from "@/features/admin/products/components/ImageUploadField";
import { uploadImageWithDetails } from "@/features/admin/products/services/storageService";
import type { CurrencyCode, StoreSettings } from "../types/storeSettings";
import {
  deleteStoreSignatureImage,
  publicIdFromCloudinaryUrl,
} from "../services/storeSignatureService";


interface StoreSettingsFormProps {
  initialValues: StoreSettings;
  isSaving: boolean;
  onSubmit: (values: StoreSettings) => void;
}


const currencies: CurrencyCode[] = ["INR", "USD", "EUR", "GBP"];


// Reads an image's pixel size without uploading it.
const readImageSize = (file: File) =>
  new Promise<{ width: number; height: number } | null>((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };

    img.src = url;
  });


export default function StoreSettingsForm({
  initialValues,
  isSaving,
  onSubmit,
}: StoreSettingsFormProps) {
  const [values, setValues] = useState(initialValues);


  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);


  const dirty = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(initialValues),
    [values, initialValues],
  );


  const handleChange = (key: keyof StoreSettings, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };


  const [signatureUploading, setSignatureUploading] = useState(false);
  const [signatureProgress, setSignatureProgress] = useState(0);
  const [signatureError, setSignatureError] = useState("");


  const [signatureRemoving, setSignatureRemoving] = useState(false);


  // The ID of the signature currently shown (saved ID, or worked out from the address).
  const currentSignatureId = () =>
    values.signaturePublicId ||
    publicIdFromCloudinaryUrl(values.signatureUrl ?? "") ||
    "";


  const handleSignatureFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];


    if (!file) return;


    setSignatureError("");


    if (file.type !== "image/png" && file.type !== "image/webp") {
      setSignatureError("Please upload a PNG with a transparent background.");
      event.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      setSignatureError("Please choose an image under 1 MB.");
      event.target.value = "";
      return;
    }

    const dimensions = await readImageSize(file);

    if (!dimensions) {
      setSignatureError("This image could not be read. Please try another file.");
      event.target.value = "";
      return;
    }

    if (dimensions.width < 300 || dimensions.height < 80) {
      setSignatureError(
        `Image is too small (${dimensions.width} × ${dimensions.height} px). Use at least 300 × 80 px.`,
      );
      event.target.value = "";
      return;
    }

    const ratio = dimensions.width / dimensions.height;

    if (ratio < 2 || ratio > 6) {
      setSignatureError(
        "Please crop the image close to the signature, wide and short (about 3.5 : 1, for example 600 × 165 px).",
      );
      event.target.value = "";
      return;
    }


    const previousId = currentSignatureId();


    try {
      setSignatureUploading(true);
      setSignatureProgress(0);


      const uploaded = await uploadImageWithDetails(
        file,
        "store/signature",
        setSignatureProgress,
      );


      handleChange("signatureUrl", uploaded.secureUrl);
      handleChange("signaturePublicId", uploaded.publicId);


      // Replacing a signature: remove the old file so nothing is left behind.
      if (previousId && previousId !== uploaded.publicId) {
        void deleteStoreSignatureImage(previousId).catch((error) =>
          console.error("Old signature could not be deleted:", error),
        );
      }
    } catch (error) {
      console.error("Signature upload failed:", error);
      setSignatureError("The signature could not be uploaded. Please try again.");
    } finally {
      setSignatureUploading(false);
      event.target.value = "";
    }
  };


  const handleRemoveSignature = async () => {
    const id = currentSignatureId();


    setSignatureError("");


    try {
      setSignatureRemoving(true);


      if (id) await deleteStoreSignatureImage(id);


      handleChange("signatureUrl", "");
      handleChange("signaturePublicId", "");
    } catch (error) {
      console.error("Signature could not be deleted:", error);
      setSignatureError(
        "The signature could not be deleted from Cloudinary. Please try again.",
      );
    } finally {
      setSignatureRemoving(false);
    }
  };
  // One text field, wired to a settings key.
  const text = (
    key: keyof StoreSettings,
    label: string,
    props: Partial<TextFieldProps> = {},
  ) => (
    <TextField
      fullWidth
      label={label}
      value={(values[key] as string | undefined) ?? ""}
      onChange={(event) => handleChange(key, event.target.value)}
      {...props}
    />
  );


  return (
    <Stack spacing={3}>
      <SectionCard
        title="Business details"
        subtitle="Shown on the website and printed on invoices."
      >
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>{text("storeName", "Store name")}</Grid>
          <Grid size={{ xs: 12, md: 6 }}>{text("email", "Email")}</Grid>
          <Grid size={{ xs: 12, md: 6 }}>{text("phoneNumber", "Phone number")}</Grid>
          <Grid size={{ xs: 12, md: 6 }}>{text("whatsappNumber", "WhatsApp number")}</Grid>
        </Grid>


        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          The GST number is set on the{" "}
          <MuiLink component={Link} to="/admin/tax">
            Tax (GST)
          </MuiLink>{" "}
          page.
        </Typography>
      </SectionCard>


      <SectionCard title="Address">
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>{text("addressLine1", "Address line 1")}</Grid>
          <Grid size={{ xs: 12 }}>{text("addressLine2", "Address line 2")}</Grid>
          <Grid size={{ xs: 12, md: 3 }}>{text("city", "City")}</Grid>
          <Grid size={{ xs: 12, md: 3 }}>{text("state", "State")}</Grid>
          <Grid size={{ xs: 12, md: 3 }}>{text("postalCode", "Postal code")}</Grid>
          <Grid size={{ xs: 12, md: 3 }}>{text("country", "Country")}</Grid>
        </Grid>
      </SectionCard>


      <SectionCard title="Invoices and support">
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <AdminSelect
              fullWidth
              label="Currency"
              value={values.currency}
              onChange={(event) => handleChange("currency", event.target.value)}
            >
              {currencies.map((currency) => (
                <MenuItem key={currency} value={currency}>
                  {currency}
                </MenuItem>
              ))}
            </AdminSelect>
          </Grid>


          <Grid size={{ xs: 12, md: 6 }}>{text("invoicePrefix", "Invoice prefix")}</Grid>
          <Grid size={{ xs: 12, md: 6 }}>{text("supportEmail", "Support email")}</Grid>
          <Grid size={{ xs: 12, md: 6 }}>{text("supportPhone", "Support phone")}</Grid>


          <Grid size={{ xs: 12 }}>
            {text("invoiceFooter", "Invoice footer", {
              multiline: true,
              minRows: 3,
              helperText: "Printed at the bottom of invoices.",
            })}
          </Grid>
        </Grid>
      </SectionCard>


      <SectionCard
        title="Signature on GST invoices"
        subtitle="Printed above 'Authorised signatory' on GST tax invoices and credit notes."
      >
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Sign with a dark pen on white paper, then remove the background so
            only the signature is left.
          </Typography>

          <Box
            component="ul"
            sx={{
              m: 0,
              pl: 2.5,
              color: "text.secondary",
              typography: "body2",
              "& li": { mb: 0.5 },
            }}
          >
            <li>Format: PNG with a transparent background (WebP also works)</li>
            <li>Recommended size: 600 × 165 px (wide and short, about 3.5 : 1)</li>
            <li>Minimum size: 300 × 80 px</li>
            <li>File size: under 1 MB</li>
            <li>Crop close to the signature, with no empty space around it</li>
            <li>It prints about 44 × 12 mm on the invoice and credit note</li>
          </Box>


          <ImageUploadField
            allowedTypes={["image/png", "image/webp"]}
            uploading={signatureUploading}
            progress={signatureProgress}
            onSelectFile={handleSignatureFile}
          />


          {signatureError && <Alert severity="error">{signatureError}</Alert>}


          {values.signatureUrl && (
            <Stack spacing={1} sx={{ alignItems: "flex-start" }}>
              <Box
                sx={{
                  p: 2,
                  bgcolor: "#FFFFFF",
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                }}
              >
                <Box
                  component="img"
                  src={values.signatureUrl}
                  alt="Signature preview"
                  sx={{
                    display: "block",
                    maxWidth: 260,
                    maxHeight: 90,
                    objectFit: "contain",
                  }}
                />
              </Box>


              <Button
                color="error"
                size="small"
                disabled={signatureRemoving || signatureUploading}
                onClick={handleRemoveSignature}
              >
                {signatureRemoving ? "Removing..." : "Remove signature"}
              </Button>
            </Stack>
          )}


          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              {text("signerName", "Name of authorised signatory", {
                helperText: "Printed under the signature, e.g. the owner's name.",
              })}
            </Grid>
          </Grid>
        </Stack>
      </SectionCard>


      <SectionCard
        title="Homepage announcements"
        subtitle="Short messages shown around the homepage hero banner."
      >
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            {text("announcementTopText", "Top announcement text", {
              helperText: "Displayed above the homepage hero banner.",
            })}
          </Grid>
          <Grid size={{ xs: 12 }}>
            {text("announcementBottomText", "Bottom announcement text", {
              helperText: "Displayed below the homepage hero banner.",
            })}
          </Grid>
        </Grid>
      </SectionCard>


      {/* Stays in view while scrolling, so Save is always reachable. */}
      <Box
        sx={{
          position: "sticky",
          bottom: 0,
          zIndex: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1.5,
          p: 1.5,
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {dirty ? "You have unsaved changes." : "All changes are saved."}
        </Typography>


        <Stack direction="row" spacing={1}>
          <Button
            disabled={!dirty || isSaving}
            onClick={() => setValues(initialValues)}
          >
            Discard
          </Button>


          <Button
            variant="contained"
            disabled={!dirty || isSaving}
            onClick={() => onSubmit(values)}
          >
            {isSaving ? "Saving..." : "Save settings"}
          </Button>
        </Stack>
      </Box>
    </Stack>
  );
}