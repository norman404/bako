# Categories

Categories organize the catalog, and the POS filters products by category when the feature is on.

## Sub-features

- `category-filter` narrows the POS to one category.
- `category-create` and `category-edit` maintain a category.
- `category-archive` removes an empty category.

## How to get to it (user POV)

- Turn on **Categorías** in **Configuración → Funciones**.
- Use the category buttons in the POS sidebar, or above the catalog in a narrow window.
- Maintain them in **Administración → Categorías**.

## Driving it with macOS Accessibility

Preconditions: fresh run, doctor passes, POS visible.

- **Filter:** Only the two drinks remain, then the full catalog returns.
  ```bash
  features on Categorías
  bako press AXCheckBox 'Bebidas*'
  bako wait 'Agregar Taco al pastor' --gone
  bako wait 'Agregar Coca Cola'
  bako press AXCheckBox 'Todo*'
  bako wait 'Agregar Taco al pastor'
  ```
- **Create:** A missing description blocks the creation; with it, the category joins the list.
  ```bash
  admin Categorías
  bako press AXButton 'Nueva categoría'
  bako fill Nombre Desayunos
  bako press AXButton 'Crear categoría'
  bako wait 'Escribe la descripción.'
  bako fill Descripción 'Hasta las 12'
  bako press AXButton 'Crear categoría'
  bako wait 'Desayunos Hasta las 12'
  ```
- **Edit:** The list shows the edited description.
  ```bash
  bako press AXButton 'Desayunos*'
  bako fill Descripción 'Hasta las 13'
  bako press AXButton 'Guardar cambios'
  bako wait 'Desayunos Hasta las 13'
  ```
- **Archive:** The category leaves the list and the query returns `Hasta las 13|1`.
  ```bash
  bako press AXButton 'Desayunos*'
  bako press AXButton Archivar
  bako press AXButton Archivar --in '¿Archivar Desayunos?'
  bako wait Desayunos --gone
  bako query "SELECT description,deleted_at IS NOT NULL FROM categories WHERE name='Desayunos'"
  ```

- **Refuse to archive:** The form explains that the category still has active products, and the query returns `1`.
  ```bash
  bako press AXButton 'Tacos*'
  bako press AXButton Archivar
  bako press AXButton Archivar --in '¿Archivar Tacos?'
  bako wait 'Tiene productos activos. Archívalos o muévelos a otra categoría primero.'
  bako query "SELECT deleted_at IS NULL FROM categories WHERE name='Tacos'"
  ```

## Gotchas

- A category has no menu of its own: each menu shows the categories of its products.
