import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import { About, Vision, Contact, GalleryPage, ListPage, NewsList, NotFound } from './pages/Lists';
import { BookDetail, OrgDetail, NewsDetail } from './pages/Details';

const Admin = lazy(() => import('./admin/AdminApp'));

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<Suspense fallback={null}><Admin /></Suspense>} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="vision" element={<Vision />} />
        <Route path="contact" element={<Contact />} />
        <Route path="gallery" element={<GalleryPage />} />
        <Route path="books" element={<ListPage k="books" />} />
        <Route path="books/:slug" element={<BookDetail />} />
        <Route path="institutions" element={<ListPage k="institutions" />} />
        <Route path="institutions/:slug" element={<OrgDetail table="institutions" />} />
        <Route path="foundations" element={<ListPage k="foundations" />} />
        <Route path="foundations/:slug" element={<OrgDetail table="foundations" />} />
        <Route path="social-activities" element={<ListPage k="social" />} />
        <Route path="awards" element={<ListPage k="awards" />} />
        <Route path="research" element={<ListPage k="research" />} />
        <Route path="media" element={<ListPage k="media" />} />
        <Route path="news" element={<NewsList />} />
        <Route path="news/:slug" element={<NewsDetail />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
