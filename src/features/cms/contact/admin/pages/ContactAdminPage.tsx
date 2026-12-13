import { Alert, Button, Skeleton, Stack } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";

import PageContainer from "@/components/common/PageContainer";
import PageHeader from "@/components/common/PageHeader";

import ContactForm from "../../components/ContactForm";
import { useContactSettings } from "../../hooks/useContactSettings";

export default function ContactAdminPage() {
  const queryClient = useQueryClient();

  const { contactSettings, isLoading, error, isSaving, saveContactSettings } =
    useContactSettings();

  return (
    <PageContainer>
      <PageHeader
        title="Contact Page"
        subtitle="Manage the details shown on the public Contact Us page."
      />

      {isLoading ? (
        <Stack spacing={3}>
          <Skeleton variant="rounded" height={140} />
          <Skeleton variant="rounded" height={340} />
          <Skeleton variant="rounded" height={160} />
        </Stack>
      ) : error || !contactSettings ? (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void queryClient.refetchQueries({ queryKey: ["cms", "contact"] })}
            >
              Retry
            </Button>
          }
        >
          Failed to load contact settings.
        </Alert>
      ) : (
        <ContactForm
          initial={contactSettings}
          isSaving={isSaving}
          onSave={(values) => saveContactSettings(values)}
        />
      )}
    </PageContainer>
  );
}