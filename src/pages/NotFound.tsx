import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import Navbar from "@/components/Navbar";

const NotFound = () => {
  return (
    <>
      <Navbar />
      <section className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <span className="font-mono text-xs tracking-wide text-muted-foreground">
          404
        </span>
        <h1 className="mt-3 font-heading text-2xl font-extrabold text-foreground">
          Nothing's explaining itself here.
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          That page doesn't exist, or the link's out of date. Nothing on your
          end went wrong.
        </p>
        <Link to="/" className={buttonVariants({ className: "mt-6" })}>
          Back to Explainly
        </Link>
      </section>
    </>
  );
};

export default NotFound;
