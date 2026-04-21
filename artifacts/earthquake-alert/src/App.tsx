import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/lib/i18n";
import { AlertPreferencesProvider } from "@/lib/alertPreferences";
import { FirebaseUserProvider } from "@/lib/firebaseUser";
import { Sidebar } from "@/components/layout/Sidebar";
import { AlertBanner } from "@/components/AlertBanner";
import { useEarthquakeNotifications } from "@/hooks/useEarthquakeNotifications";
import Dashboard from "@/pages/Dashboard";
import MapView from "@/pages/MapView";
import Alerts from "@/pages/Alerts";
import Analysis from "@/pages/Analysis";
import Statistics from "@/pages/Statistics";
import EmergencyContacts from "@/pages/EmergencyContacts";
import MorseChat from "@/pages/MorseChat";
import Settings from "@/pages/Settings";
import Chat from "@/pages/Chat";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 2,
    },
  },
});

function NotificationEngine() {
  const { activeBanner, dismissBanner } = useEarthquakeNotifications();
  return <AlertBanner banner={activeBanner} onDismiss={dismissBanner} />;
}

function Router() {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto pt-14 md:pt-0">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/map" component={MapView} />
          <Route path="/alerts" component={Alerts} />
          <Route path="/analysis" component={Analysis} />
          <Route path="/stats" component={Statistics} />
          <Route path="/emergency" component={EmergencyContacts} />
          <Route path="/morse" component={MorseChat} />
          <Route path="/settings" component={Settings} />
          <Route path="/chat" component={Chat} />
          <Route path="/chat/:userId" component={Chat} />
          <Route component={NotFound} />
        </Switch>
      </main>
      <NotificationEngine />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AlertPreferencesProvider>
          <FirebaseUserProvider>
            <TooltipProvider>
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                <Router />
              </WouterRouter>
              <Toaster />
            </TooltipProvider>
          </FirebaseUserProvider>
        </AlertPreferencesProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;
