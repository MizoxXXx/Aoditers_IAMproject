import { describe, expect, it } from 'vitest';
import { formatAssistantText } from '../src/utils/formatAssistantText.js';

describe('assistant response formatting', () => {
  it('removes markdown markers and image markup from copied text', () => {
    const formatted = formatAssistantText(
      '## Findings\n\n- **Review** the [access list](https://example.test/list).\n![diagram](https://example.test/diagram.png)\n`A.5.15`'
    );

    expect(formatted).toBe('Findings\n\n• Review the access list.\n\nA.5.15');
    expect(formatted).not.toMatch(/##|!\[|\]\(|https:\/\//);
  });

  it('keeps ordinary paragraphs readable', () => {
    expect(formatAssistantText('Check the access review.\nKeep the finding with its evidence.'))
      .toBe('Check the access review.\nKeep the finding with its evidence.');
  });
});
