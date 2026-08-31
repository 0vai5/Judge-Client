import ResourceUploadFlow from "@/components/dashboard/ResourceUploadFlow";

const DashboardHome = () => {
  return (
    <div className="mx-auto flex min-h-vh max-w-2xl flex-col justify-center px-4 py-16">
      <h1 className="font-heading text-3xl">What are you learning today?</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Upload what you're studying and talk it through — I'll listen and
        push back where it's vague.
      </p>

      <div className="mt-8">
        <ResourceUploadFlow />
      </div>
    </div>
  );
};

export default DashboardHome;