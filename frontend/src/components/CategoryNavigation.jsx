import { useRef } from 'react'

function CategoryNavigation({
  categories,
  expandedCategoryId,
  selectedCategoryId,
  onSelect,
  onOpen,
  onClose,
}) {
  const keyboardNavigation = useRef(false)

  return (
    <nav
      className="category-navigation"
      aria-label="Danh mục hoa"
      onPointerDown={() => {
        keyboardNavigation.current = false
      }}
      onKeyDown={() => {
        keyboardNavigation.current = true
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') {
          onClose()
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          onClose()
        }
      }}
    >
      <button
        className={`category-button${selectedCategoryId ? '' : ' is-selected'}`}
        type="button"
        aria-pressed={!selectedCategoryId}
        onClick={() => {
          onSelect(null)
          onClose()
        }}
        onFocus={onClose}
      >
        Tất cả hoa
      </button>
      {categories.map((category) => (
        <div
          className="category-group"
          key={category._id}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse' && category.children.length > 0) {
              onOpen(category._id)
            }
          }}
          onFocus={() => {
            if (keyboardNavigation.current && category.children.length > 0) {
              onOpen(category._id)
            }
          }}
        >
          <button
            className={`category-button${selectedCategoryId === category._id ? ' is-selected' : ''}`}
            type="button"
            aria-pressed={selectedCategoryId === category._id}
            aria-expanded={
              category.children.length > 0
                ? expandedCategoryId === category._id
                : undefined
            }
            aria-controls={
              category.children.length > 0 && expandedCategoryId === category._id
                ? `category-${category._id}-children`
                : undefined
            }
            onClick={() => onSelect(category._id)}
          >
            {category.name}
          </button>
          {category.children.length > 0 && (
            <button
              className="category-disclosure"
              type="button"
              aria-label={`Mở danh mục con của ${category.name}`}
              aria-expanded={expandedCategoryId === category._id}
              aria-controls={
                expandedCategoryId === category._id
                  ? `category-${category._id}-children`
                  : undefined
              }
              onClick={() => {
                if (expandedCategoryId === category._id) {
                  onClose()
                } else {
                  onOpen(category._id)
                }
              }}
            >
              <span aria-hidden="true">⌄</span>
            </button>
          )}
          {expandedCategoryId === category._id && category.children.length > 0 && (
            <section
              className="category-mega-panel"
              id={`category-${category._id}-children`}
              aria-label={`Danh mục ${category.name}`}
            >
              <h2>{category.name}</h2>
              <div className="category-mega-items">
                {category.children.map((child) => (
                  <button
                    className={`category-button category-child${selectedCategoryId === child._id ? ' is-selected' : ''}`}
                    key={child._id}
                    type="button"
                    aria-pressed={selectedCategoryId === child._id}
                    onClick={() => onSelect(child._id)}
                  >
                    {child.name}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      ))}
    </nav>
  )
}

export default CategoryNavigation
