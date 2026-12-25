<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('equipment_instruments', function (Blueprint $table) {
            $table->json('industries')->nullable()->after('industry');
        });

        DB::table('equipment_instruments')->orderBy('id')->each(function (object $row): void {
            if (blank($row->industry) || filled($row->industries)) {
                return;
            }

            DB::table('equipment_instruments')->where('id', $row->id)->update([
                'industries' => json_encode([$row->industry]),
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('equipment_instruments', function (Blueprint $table) {
            $table->dropColumn('industries');
        });
    }
};
