import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ProductImage from './ProductImage'

describe('ProductImage', () => {
  it('resolves a backend-relative image path against the API host', () => {
    render(<ProductImage src="/uploads/Peoly.jpg" alt="Red roses" />)

    expect(screen.getByRole('img', { name: 'Red roses' })).toHaveAttribute(
      'src',
      'http://localhost:5000/uploads/Peoly.jpg',
    )
  })
})
