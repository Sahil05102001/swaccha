import { Alert, Button, Skeleton, Stack } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";

import PageContainer from "@/components/common/PageContainer";
import PageHeader from "@/components/common/PageHeader";

import FaqForm from "../../components/FaqForm";
import { useFaqSettings } from "../../hooks/useFaqSettings";

export default function FaqAdminPage() {
  const queryClient = useQueryClient();

  const { faqSettings, isLoading, error, isSaving, saveFaqSettings } = useFaqSettings();

  return (
    <PageContainer>
      <PageHeader
        title="FAQ"
        subtitle="Manage the questions and answers shown on the FAQ page."
      />

      {isLoading ? (
        <Stack spacing={3}>
          <Skeleton variant="rounded" height={180} />
          <Skeleton variant="rounded" height={320} />
        </Stack>
      ) : error || !faqSettings ? (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void queryClient.refetchQueries({ queryKey: ["cms", "faq"] })}
            >
              Retry
            </Button>
          }
        >
          Failed to load the FAQ.
        </Alert>
      ) : (
        <FaqForm
          initial={faqSettings}
          isSaving={isSaving}
          onSave={(values) => saveFaqSettings(values)}
        />
      )}
    </PageContainer>
  );
}