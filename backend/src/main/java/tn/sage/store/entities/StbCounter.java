package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;
@Entity
@Table(name = "stb_counters")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class StbCounter {

    @Id
    @Column(name = "day_code", length = 6, nullable = false)
    private String dayCode; // ddMMyy

    @Column(name = "last_seq", nullable = false)
    private int lastSeq;
}
