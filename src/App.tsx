import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AdminRoom } from "./pages/AdminRoom";
import { BriefPage } from "./pages/BriefPage";
import { CreateRoom } from "./pages/CreateRoom";
import { DemoRedirect } from "./pages/DemoRedirect";
import { JoinRoom } from "./pages/JoinRoom";
import { Landing } from "./pages/Landing";
import { StoryPage } from "./pages/StoryPage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/new" element={<CreateRoom />} />
        <Route path="/demo" element={<DemoRedirect />} />
        <Route path="/join/:token" element={<JoinRoom />} />
        <Route path="/admin/:token" element={<AdminRoom />} />
        <Route path="/story/:token" element={<StoryPage />} />
        <Route path="/brief/:token" element={<BriefPage />} />
      </Routes>
    </BrowserRouter>
  );
}
