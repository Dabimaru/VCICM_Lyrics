export function expandTabsToSpaces(value: string, tabWidth = 4) {
  return value
    .split('\n')
    .map((line) => {
      let column = 0

      return [...line]
        .map((character) => {
          if (character !== '\t') {
            column += 1
            return character
          }

          const spaces = tabWidth - (column % tabWidth)
          column += spaces
          return ' '.repeat(spaces)
        })
        .join('')
    })
    .join('\n')
}

export function insertTabAtSelection(value: string, start: number, end: number) {
  const selectionStart = Math.max(0, Math.min(value.length, start))
  const selectionEnd = Math.max(selectionStart, Math.min(value.length, end))
  const prefix = value.slice(0, selectionStart)
  const currentColumn = prefix.length - prefix.lastIndexOf('\n') - 1
  const spaces = 4 - (currentColumn % 4)
  const insertion = ' '.repeat(spaces)
  const nextValue = `${prefix}${insertion}${value.slice(selectionEnd)}`

  return {
    value: nextValue,
    cursor: selectionStart + insertion.length,
  }
}
