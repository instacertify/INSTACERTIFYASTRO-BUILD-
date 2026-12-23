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
}
