import { Admin, CustomRoutes, Resource } from 'react-admin';
import { ForgotPasswordPage, LoginPage, SetPasswordPage, defaultI18nProvider } from 'ra-supabase';
import { Route } from 'react-router-dom';
import CategoryIcon from '@mui/icons-material/Category';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import ReceiptIcon from '@mui/icons-material/Receipt';
import PeopleIcon from '@mui/icons-material/People';
import { authProvider, dataProvider } from './supabase';
import * as R from './resources';

export const App = () => (
  <Admin
    title="Pharmacy Admin"
    dataProvider={dataProvider}
    authProvider={authProvider}
    i18nProvider={defaultI18nProvider}
    loginPage={LoginPage}
    requireAuth
  >
    <Resource name="products" icon={LocalPharmacyIcon} recordRepresentation="name"
              list={R.ProductList} edit={R.ProductEdit} create={R.ProductCreate} />
    <Resource name="categories" icon={CategoryIcon} recordRepresentation="name"
              list={R.CategoryList} edit={R.CategoryEdit} create={R.CategoryCreate} />
    <Resource name="orders" icon={ReceiptIcon} list={R.OrderList} edit={R.OrderEdit} />
    <Resource name="order_items" />
    <Resource name="profiles" icon={PeopleIcon} options={{ label: 'Users' }} recordRepresentation="email"
              list={R.ProfileList} edit={R.ProfileEdit} show={R.ProfileShow} />
    <CustomRoutes noLayout>
      <Route path={SetPasswordPage.path} element={<SetPasswordPage />} />
      <Route path={ForgotPasswordPage.path} element={<ForgotPasswordPage />} />
    </CustomRoutes>
  </Admin>
);
