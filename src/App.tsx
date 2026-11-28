import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppStateProvider } from './hooks/useAppState';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { BasketBuilderPage } from './pages/BasketBuilderPage';
import { FarmerDetailPage, FarmersPage } from './pages/FarmersPage';
import { CartPage, WishlistPage } from './pages/CartAndWishlistPages';
import { CheckoutPage, OrderConfirmationPage } from './pages/CheckoutAndOrderPages';
import {
  AccountPage,
  AuthCallbackPage,
  LoginPage,
  OrderDetailPage,
  OrdersPage,
  ResetPasswordPage,
} from './pages/AccountAndAuthPages';
import {
  AboutPage,
  CommunityBuyingPage,
  ContactPage,
  InfoPage,
  NotFoundPage,
  SellPage,
  TraceabilityPage,
} from './pages/StaticAndInquiryPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, search]);
  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppStateProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/category/:slug" element={<ShopPage />} />
              <Route path="/product/:slug" element={<ProductDetailPage />} />
              <Route path="/basket-builder" element={<BasketBuilderPage />} />
              <Route path="/farmers" element={<FarmersPage />} />
              <Route path="/farmers/:slug" element={<FarmerDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-confirmation/:id" element={<OrderConfirmationPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/account/orders" element={<OrdersPage />} />
              <Route path="/account/orders/:id" element={<OrderDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/traceability" element={<TraceabilityPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/sell" element={<SellPage />} />
              <Route path="/community-buying" element={<CommunityBuyingPage />} />
              <Route
                path="/delivery-schedule"
                element={
                  <InfoPage
                    title="Dhaka Delivery Schedule"
                    badge="Same-Day Cold Dispatch"
                    sections={[
                      {
                        heading: 'Morning Harvest Cutoff (11:00 AM)',
                        body: 'Orders placed before 11:00 AM Asia/Dhaka are harvested at dawn and delivered across Gulshan, Banani, Dhanmondi, Uttara, Mirpur, Bashundhara, Mohammadpur, Badda, Motijheel, and Wari the very same day.',
                      },
                      {
                        heading: 'Delivery Slots & Free Shipping',
                        body: 'Choose Morning (10 AM–1 PM), Afternoon (2 PM–5 PM), or Evening (5:30 PM–8:30 PM). Standard Dhaka delivery is ৳60 and becomes FREE automatically on orders of ৳799 or more.',
                      },
                    ]}
                  />
                }
              />
              <Route
                path="/freshness-guarantee"
                element={
                  <InfoPage
                    title="100% Freshness Guarantee"
                    badge="Quality Assurance"
                    sections={[
                      {
                        heading: 'Zero Carbide, Zero Formalin Screening',
                        body: 'Every regional hub conducts rapid colorimetric and visual freshness audits before crates leave for Tejgaon and Uttara.',
                      },
                      {
                        heading: 'Instant Doorstep Inspection',
                        body: 'Open your crate on arrival. If any vegetable or fruit is bruised or not up to standard, refuse it on the spot or report it within 12 hours.',
                      },
                    ]}
                  />
                }
              />
              <Route
                path="/refund-policy"
                element={
                  <InfoPage
                    title="Refund & Replacement Policy"
                    badge="Hassle-Free Support"
                    sections={[
                      {
                        heading: 'Same-Day Replacement or Full Credit',
                        body: 'Send a quick photo to hello@krishikotha.bd or call +880 9612-445566 within 12 hours of delivery for an instant same-day replacement.',
                      },
                    ]}
                  />
                }
              />
              <Route
                path="/faq"
                element={
                  <InfoPage
                    title="Frequently Asked Questions"
                    badge="Help Center"
                    sections={[
                      {
                        heading: 'How does the 15% Weekly Basket Saving work?',
                        body: 'Whenever your cart contains 4 or more distinct basket-eligible farm products, 15% is deducted automatically—and can be combined with seasonal coupons like KRISHI100 on ৳799+ orders.',
                      },
                      {
                        heading: 'Can I shop without creating an account first?',
                        body: 'Yes! Tap "Continue as Guest" to save items, apply coupons, and place orders immediately. You can upgrade your Guest session to an Email or Google account anytime without losing your basket.',
                      },
                    ]}
                  />
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </AppStateProvider>
    </QueryClientProvider>
  );
}
