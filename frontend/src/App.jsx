import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { FaceShapeProvider } from "./context/FaceShapeContext";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import DetectPage from "./pages/DetectPage";
import RecommendationPage from "./pages/RecommendationPage";

export default function App() {
  return (
    <BrowserRouter>
      <FaceShapeProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/deteksi" element={<DetectPage />} />
            <Route path="/rekomendasi" element={<RecommendationPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </FaceShapeProvider>
    </BrowserRouter>
  );
}
