import React from 'react';
import Footer from './components/Footer';
import Header from './components/Header';
import ModalUnduh from './components/ModalUnduh';
import PanelData from './components/PanelData';
import PanelDeskriptif from './components/PanelDeskriptif';
import PanelGrafik from './components/PanelGrafik';
import PanelUji from './components/PanelUji';
import Sidebar from './components/Sidebar';
import ToastContainer from './components/ToastContainer';
import { DataProvider, useData } from './context/DataContext';

function MiniStatLayout() {
  const { activePanel } = useData();

  return (
    <div className="app-shell">
      <Header />
      <div className="app-body">
        <Sidebar />
        <main className="app-main">
          {activePanel === 'data' && <PanelData />}
          {activePanel === 'deskriptif' && <PanelDeskriptif />}
          {activePanel === 'uji' && <PanelUji />}
          {activePanel === 'grafik' && <PanelGrafik />}
        </main>
      </div>
      <Footer />
      <ModalUnduh />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <DataProvider>
      <MiniStatLayout />
    </DataProvider>
  );
}
