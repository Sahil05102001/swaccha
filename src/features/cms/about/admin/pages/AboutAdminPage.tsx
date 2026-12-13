import { Alert, Button, Skeleton, Stack } from "@mui/material";

import PageContainer from "@/components/common/PageContainer";
import PageHeader from "@/components/common/PageHeader";

import AboutForm from "../../components/AboutForm";
import {
  useAboutSettings,
  useSaveAboutSettings,
} from "../../hooks/useAboutSettings";

export default function AboutAdminPage() {
  const { data: settings, isLoading, isError, refetch } = useAboutSettings();

  const saveMutation = useSaveAboutSettings();

  return (
    <PageContainer>
      <PageHeader
        title="About Us"
        subtitle="Manage the content shown on the About Us page."
      />

      {isLoading ? (
        <Stack spacing={3}>
          <Skeleton variant="rounded" height={320} />
          <Skeleton variant="rounded" height={220} />
          <Skeleton variant="rounded" height={220} />
        </Stack>
      ) : isError || !settings ? (
        <Alert
          severity="error"
          action={<Button color="inherit" size="small" onClick={() => void refetch()}>Retry</Button>}
        >
          Failed to load the About page content.
        </Alert>
      ) : (
        <AboutForm
          initialValues={settings}
          isSaving={saveMutation.isPending}
          onSubmit={(values) => saveMutation.mutateAsync(values)}
        />
      )}
    </PageContainer>
  );
}