<x-dynamic-component :component="$getFieldWrapperView()" :field="$field">
    <div class="lv-editor" x-data="{ search: '', custom: '' }">
        <style>
            .lv-editor { display: grid; gap: 1rem; color: inherit; }
            .lv-editor input { width: 100%; border: 1px solid #d1d5db; border-radius: .5rem; padding: .55rem .75rem; background: transparent; color: inherit; font-size: .875rem; }
            .lv-editor .lv-list { border: 1px solid rgba(107,114,128,.3); border-radius: .65rem; overflow: hidden; }
            .lv-editor .lv-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .7rem .85rem; border-bottom: 1px solid rgba(107,114,128,.2); }
            .lv-editor .lv-row:last-child { border-bottom: 0; }
            .lv-editor .lv-row.lv-hidden { background: rgba(245,158,11,.10); }
            .lv-editor .lv-copy { min-width: 0; flex: 1; overflow-wrap: anywhere; }
            .lv-editor .lv-kind { display: block; font-size: .72rem; opacity: .7; margin-bottom: .15rem; }
            .lv-editor .lv-label { font-size: .875rem; line-height: 1.4; }
            .lv-editor .lv-controls { display: flex; flex: none; gap: .25rem; }
            .lv-editor button { border: 1px solid #d1d5db; border-radius: .4rem; padding: .35rem .65rem; font-size: .8rem; cursor: pointer; background: transparent; color: inherit; white-space: nowrap; }
            .lv-editor button[aria-pressed="true"] { background: #075477; border-color: #075477; color: white; }
            .lv-editor button.lv-off[aria-pressed="true"] { background: #92400e; border-color: #92400e; }
            .lv-editor button:disabled { opacity: .5; cursor: default; }
            .lv-editor button:focus-visible, .lv-editor input:focus-visible { outline: 2px solid #075477; outline-offset: 2px; }
            .lv-editor summary { cursor: pointer; font-weight: 600; font-size: .875rem; padding: .4rem 0; }
            .lv-editor .lv-manual { display: flex; gap: .5rem; align-items: center; }
            .lv-editor .lv-help { font-size: .8rem; opacity: .75; }
            @media (max-width: 640px) {
                .lv-editor .lv-row { align-items: stretch; flex-direction: column; gap: .5rem; }
                .lv-editor .lv-manual { flex-direction: column; align-items: stretch; }
            }
        </style>

        <label>
            <span class="lv-kind">Search elements in this section</span>
            <input type="search" x-model="search" placeholder="Search headings, text, images, buttons…" />
        </label>

        <div class="lv-list">
            @forelse ($elements as $element)
                @php
                    $key = $element['key'];
                    $isHidden = isset($savedElements[$key]);
                    $parentHidden = false;
                    if (! empty($element['path'])) {
                        foreach ($savedElements as $savedElement) {
                            if (($savedElement['key'] ?? '') !== $key
                                && ($savedElement['section'] ?? null) === ($element['section'] ?? null)
                                && ! empty($savedElement['path'])
                                && str_starts_with($element['path'], $savedElement['path'].'/')) {
                                $parentHidden = true;
                                break;
                            }
                        }
                    }
                @endphp
                <div class="lv-row {{ $isHidden ? 'lv-hidden' : '' }}" wire:key="visibility-{{ $key }}"
                    x-show="!search || @js(mb_strtolower(($element['kind'] ?? '').' '.($element['label'] ?? ''))).includes(search.toLowerCase())">
                    <div class="lv-copy">
                        <span class="lv-kind">{{ $element['kind'] ?? 'Element' }}{{ $parentHidden ? ' · Hidden with its parent element' : '' }}</span>
                        <span class="lv-label">{{ $element['label'] ?? '' }}</span>
                    </div>
                    @if (! empty($element['required']))
                        <span class="lv-help">Required to send this form. You can hide the whole form.</span>
                    @else
                        <div class="lv-controls" role="group" aria-label="Visibility of {{ $element['label'] ?? 'element' }}">
                            <button type="button" aria-pressed="{{ $isHidden ? 'false' : 'true' }}" @disabled($field->isDisabled())
                                wire:click="setLandingElementVisibility(@js($key), false)">Show</button>
                            <button type="button" class="lv-off" aria-pressed="{{ $isHidden ? 'true' : 'false' }}" @disabled($field->isDisabled())
                                wire:click="setLandingElementVisibility(@js($key), true)">Do not show</button>
                        </div>
                    @endif
                </div>
            @empty
                <div class="lv-row"><span class="lv-help">No elements of this type are listed here. You can hide other text below.</span></div>
            @endforelse
        </div>

        <div>
            <label>
                <span class="lv-label">Hide other text</span>
                <span class="lv-help">Enter the exact text of an element that you added or changed.</span>
            </label>
            <div class="lv-manual" style="margin-top: .4rem">
                <input type="text" x-model="custom" maxlength="3000" aria-label="Text to hide" placeholder="Exact text on the page"
                    x-on:keydown.enter.prevent="if (custom.trim()) { $wire.hideLandingElementText(custom, @js($selectedSection)); custom = ''; }" />
                <button type="button" @disabled($field->isDisabled())
                    x-on:click="if (custom.trim()) { $wire.hideLandingElementText(custom, @js($selectedSection)); custom = ''; }">Do not show</button>
            </div>
        </div>

        <details @if(count($savedElements)) open @endif>
            <summary>Elements marked Do not show ({{ count($savedElements) }})</summary>
            @if (count($savedElements))
                <div class="lv-list">
                    @foreach ($savedElements as $key => $element)
                        <div class="lv-row" wire:key="saved-visibility-{{ $key }}">
                            <div class="lv-copy">
                                <span class="lv-kind">{{ $visibilitySections[$element['section'] ?? ''] ?? ($element['section'] ?? 'Whole page') }} · {{ $element['kind'] ?? 'Element' }}</span>
                                <span class="lv-label">{{ $element['label'] ?? '' }}</span>
                            </div>
                            <button type="button" @disabled($field->isDisabled()) wire:click="setLandingElementVisibility(@js($key), false)">Show again</button>
                        </div>
                    @endforeach
                </div>
            @endif
        </details>
    </div>
</x-dynamic-component>
