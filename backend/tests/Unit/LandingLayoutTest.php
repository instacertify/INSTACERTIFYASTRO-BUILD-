<?php

namespace Tests\Unit;

use App\Support\LandingLayout;
use PHPUnit\Framework\TestCase;

class LandingLayoutTest extends TestCase
{
    public function test_protocol_relative_links_are_dropped(): void
    {
        $this->assertNull(LandingLayout::safeHref('//evil.example'));
        $this->assertNull(LandingLayout::safeHref('http://evil.example'));
        $this->assertSame('/certification', LandingLayout::safeHref('/certification'));
        $this->assertSame('#quote', LandingLayout::safeHref('#quote'));
        $this->assertSame('https://instacertify.com/pay', LandingLayout::safeHref('https://instacertify.com/pay'));
        $this->assertNull(LandingLayout::safeHref('/"><img src=x>'));

        $content = LandingLayout::normalize([
            'related' => ['keywords' => [
                ['text' => 'Safe', 'href' => '/certification'],
                ['text' => 'Bad', 'href' => '//evil.example'],
            ]],
            'options' => ['items' => [
                ['title' => 'ISI Mark', 'link' => '//evil.example'],
                ['title' => 'CRS', 'link' => '/certification/india/bis-crs-mark-certification'],
            ]],
        ]);

        $this->assertSame('/certification', $content['related']['keywords'][0]['href']);
        $this->assertArrayNotHasKey('href', $content['related']['keywords'][1]);
        $this->assertArrayNotHasKey('link', $content['options']['items'][0]);
        $this->assertSame('/certification/india/bis-crs-mark-certification', $content['options']['items'][1]['link']);
    }

    public function test_extra_sections_keep_headings_tiles_and_hidden_rows(): void
    {
        $content = LandingLayout::normalize([
            'steps' => ['heading' => 'Old process name'],
            'layout' => [
                ['type' => 'steps', 'heading' => 'Your path to approval', 'menu' => 'Steps', 'enabled' => false],
                ['type' => 'tiles', 'heading' => 'Who we help', 'items' => [
                    ['title' => 'Importers', 'text' => 'Clear the goods.', 'href' => '/certification'],
                    ['title' => 'Bad link', 'href' => '//evil.example'],
                    ['title' => ''],
                ]],
                ['type' => 'gallery', 'heading' => 'On site', 'items' => [
                    ['image' => 'landing/tiles/site.webp', 'image_alt' => 'Factory floor'],
                    ['caption' => 'No photo'],
                ]],
                ['type' => 'features', 'items' => [
                    ['title' => 'Named lab', 'icon' => 'science'],
                ]],
                ['type' => 'cta', 'heading' => 'Ask for a quote', 'text' => 'We reply the same day.', 'button' => 'Get a quote'],
                ['type' => 'unknown'],
            ],
        ]);

        $this->assertSame(['steps', 'tiles', 'gallery', 'features', 'cta'], array_column($content['layout'], 'type'));
        $this->assertFalse($content['layout'][0]['enabled']);
        $this->assertSame('Your path to approval', $content['layout'][0]['heading']);
        $this->assertSame('Your path to approval', $content['steps']['heading']);
        $this->assertSame('/certification', $content['layout'][1]['items'][0]['href']);
        $this->assertArrayNotHasKey('href', $content['layout'][1]['items'][1]);
        $this->assertCount(2, $content['layout'][1]['items']);
        $this->assertSame('Factory floor', $content['layout'][2]['items'][0]['alt']);
        $this->assertCount(1, $content['layout'][2]['items']);
        $this->assertNotEmpty($content['layout'][1]['id']);
        $this->assertTrue(LandingLayout::isRepeatable('tiles'));
        $this->assertFalse(LandingLayout::isRepeatable('steps'));
    }
}
