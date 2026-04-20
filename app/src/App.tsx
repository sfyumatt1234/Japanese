import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Gojuon from './pages/Gojuon';
import Kanji from './pages/Kanji';
import Vocabulary from './pages/Vocabulary';
import Levels from './pages/Levels';
import ImportPage from './pages/Import';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="gojuon" element={<Gojuon />} />
          <Route path="kanji" element={<Kanji />} />
          <Route path="vocab" element={<Vocabulary />} />
          <Route path="levels" element={<Levels />} />
          <Route path="import" element={<ImportPage />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
