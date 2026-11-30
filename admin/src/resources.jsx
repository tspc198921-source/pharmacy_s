import {
  BooleanField, BooleanInput, Create, Datagrid, DateField, Edit, EmailField, ImageField, ImageInput,
  List, NumberField, NumberInput, ReferenceField, ReferenceInput, ReferenceManyField, SearchInput,
  SelectField, SelectInput, Show, SimpleForm, SimpleShowLayout, TextField, TextInput, required,
} from 'react-admin';

const slugify = (s = '') => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// ---------- Products ----------
const productFilters = [
  <SearchInput key="q" source="name@ilike" alwaysOn />,
  <ReferenceInput key="c" source="category_id" reference="categories" />,
  <BooleanInput key="a" source="is_active" />,
];

export const ProductList = () => (
  <List filters={productFilters} sort={{ field: 'id', order: 'DESC' }}>
    <Datagrid rowClick="edit">
      <ImageField source="image_url" label="Image" sx={{ '& img': { maxWidth: 48, maxHeight: 48 } }} />
      <TextField source="name" />
      <TextField source="active_ingredient" />
      <ReferenceField source="category_id" reference="categories" />
      <NumberField source="price" options={{ style: 'currency', currency: 'GEL' }} />
      <NumberField source="stock" />
      <BooleanField source="requires_prescription" label="Rx" />
      <BooleanField source="is_active" />
    </Datagrid>
  </List>
);

const ProductForm = () => (
  <SimpleForm>
    <TextInput source="name" validate={required()} fullWidth />
    <TextInput source="slug" validate={required()} helperText="URL part, e.g. paracetamol-500" />
    <ReferenceInput source="category_id" reference="categories" />
    <TextInput source="active_ingredient" fullWidth />
    <TextInput source="strength" helperText="e.g. 500 mg" />
    <TextInput source="dosage_form" helperText="e.g. Tablet, Syrup" />
    <TextInput source="pack_size" helperText="e.g. 20 tablets" />
    <NumberInput source="price" validate={required()} min={0} step={0.01} />
    <NumberInput source="stock" label="Quantity in stock" min={0} defaultValue={0} />
    <TextInput source="description" multiline minRows={3} fullWidth />
    <TextInput source="indications" label="Indications (what it is used for)" multiline minRows={2} fullWidth />
    <TextInput source="dosage" label="Dosage & administration" multiline minRows={2} fullWidth />
    <TextInput source="side_effects" multiline minRows={2} fullWidth />
    <TextInput source="contraindications" multiline minRows={2} fullWidth />
    <TextInput source="storage" multiline fullWidth />
    <BooleanInput source="requires_prescription" />
    <BooleanInput source="is_active" defaultValue />
    <ImageField source="image_url" label="Current image" />
    <ImageInput source="image_file" label="Upload new image" accept={{ 'image/*': [] }}>
      <ImageField source="src" title="title" />
    </ImageInput>
  </SimpleForm>
);

const withSlug = (d) => ({ ...d, slug: d.slug || slugify(d.name) });
export const ProductEdit = () => <Edit mutationMode="pessimistic"><ProductForm /></Edit>;
export const ProductCreate = () => <Create transform={withSlug}><ProductForm /></Create>;

// ---------- Categories ----------
export const CategoryList = () => (
  <List>
    <Datagrid rowClick="edit">
      <TextField source="id" />
      <TextField source="name" />
      <TextField source="slug" />
    </Datagrid>
  </List>
);
const CategoryForm = () => (
  <SimpleForm>
    <TextInput source="name" validate={required()} />
    <TextInput source="slug" validate={required()} />
  </SimpleForm>
);
export const CategoryEdit = () => <Edit><CategoryForm /></Edit>;
export const CategoryCreate = () => <Create><CategoryForm /></Create>;

// ---------- Orders ----------
const STATUSES = ['pending', 'paid', 'shipped', 'cancelled'].map((id) => ({ id, name: id }));

export const OrderList = () => (
  <List sort={{ field: 'created_at', order: 'DESC' }}
        filters={[<SelectInput key="s" source="status" choices={STATUSES} alwaysOn />]}>
    <Datagrid rowClick="edit">
      <TextField source="id" />
      <DateField source="created_at" showTime />
      <ReferenceField source="user_id" reference="profiles" label="Customer">
        <TextField source="email" />
      </ReferenceField>
      <NumberField source="total" options={{ style: 'currency', currency: 'GEL' }} />
      <SelectField source="status" choices={STATUSES} />
    </Datagrid>
  </List>
);

export const OrderEdit = () => (
  <Edit>
    <SimpleForm>
      <TextInput source="id" disabled />
      <NumberField source="total" options={{ style: 'currency', currency: 'GEL' }} />
      <SelectInput source="status" choices={STATUSES} validate={required()} />
      <ReferenceManyField reference="order_items" target="order_id" label="Items">
        <Datagrid bulkActionButtons={false}>
          <ReferenceField source="product_id" reference="products" />
          <NumberField source="quantity" />
          <NumberField source="unit_price" options={{ style: 'currency', currency: 'GEL' }} />
        </Datagrid>
      </ReferenceManyField>
    </SimpleForm>
  </Edit>
);

// ---------- Users (profiles) ----------
const ROLES = [{ id: 'customer', name: 'customer' }, { id: 'admin', name: 'admin' }];

export const ProfileList = () => (
  <List sort={{ field: 'created_at', order: 'DESC' }}>
    <Datagrid rowClick="edit" bulkActionButtons={false}>
      <EmailField source="email" />
      <TextField source="full_name" />
      <SelectField source="role" choices={ROLES} />
      <DateField source="created_at" />
    </Datagrid>
  </List>
);
export const ProfileEdit = () => (
  <Edit>
    <SimpleForm>
      <TextInput source="email" disabled />
      <TextInput source="full_name" />
      <SelectInput source="role" choices={ROLES} validate={required()} />
    </SimpleForm>
  </Edit>
);
export const ProfileShow = () => (
  <Show><SimpleShowLayout><EmailField source="email" /><TextField source="role" /></SimpleShowLayout></Show>
);
