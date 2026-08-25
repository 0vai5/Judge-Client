import { Route, Routes } from "react-router-dom";
import { LandingLayout, AuthLayout, DashboardLayout } from "@/layouts";
import { DashboardHome, Login, NotFound, Signup } from "@/pages";
import ProtectedRoute from "./ProtectedRoute";
import GuestRoute from "./GuestRoute";
import Session from "@/components/dashboard/Session";
import Landing from "@/pages/Landing";

const AppRoutes = () => {
  return (
    <Routes>
      {/* Landing Routes — no guard needed */}
      <Route path="/" element={<LandingLayout />}>
        <Route index element={<Landing />} />
      </Route>

      {/* Auth Routes — logged-in users bounced to dashboard */}
      <Route element={<GuestRoute />}>
        <Route path="/auth" element={<AuthLayout />}>
          <Route path="login" element={<Login />} />
          <Route path="signup" element={<Signup />} />
        </Route>
      </Route>

      {/* Dashboard Routes — logged-out users bounced to login */}
      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="session/:id" element={<Session />} />
        </Route>
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
