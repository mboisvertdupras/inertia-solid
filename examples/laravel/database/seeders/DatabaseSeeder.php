<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $books = [
            ['The Left Hand of Darkness', 'Ursula K. Le Guin', 1969],
            ['Dune', 'Frank Herbert', 1965],
            ['Neuromancer', 'William Gibson', 1984],
            ['Kindred', 'Octavia E. Butler', 1979],
            ['Solaris', 'Stanisław Lem', 1961],
            ['The Dispossessed', 'Ursula K. Le Guin', 1974],
            ['Hyperion', 'Dan Simmons', 1989],
            ['Foundation', 'Isaac Asimov', 1951],
            ['The Fifth Season', 'N. K. Jemisin', 2015],
            ['Snow Crash', 'Neal Stephenson', 1992],
            ['Parable of the Sower', 'Octavia E. Butler', 1993],
            ['A Fire Upon the Deep', 'Vernor Vinge', 1992],
            ['The Stars My Destination', 'Alfred Bester', 1956],
            ['Ancillary Justice', 'Ann Leckie', 2013],
            ['Roadside Picnic', 'Arkady and Boris Strugatsky', 1972],
            ['The Forever War', 'Joe Haldeman', 1974],
            ['Blindsight', 'Peter Watts', 2006],
            ['Gateway', 'Frederik Pohl', 1977],
            ['The Moon Is a Harsh Mistress', 'Robert A. Heinlein', 1966],
            ['Station Eleven', 'Emily St. John Mandel', 2014],
        ];

        DB::table('books')->insert(array_map(
            fn (array $book, int $index) => [
                'id' => $index + 1,
                'title' => $book[0],
                'author' => $book[1],
                'year' => $book[2],
            ],
            $books,
            array_keys($books),
        ));
    }
}
